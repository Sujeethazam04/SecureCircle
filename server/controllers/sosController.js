
const mongoose = require("mongoose");

const Sos = require("../models/Sos");
const LocationModel = require("../models/Location");
const EmergencyContact = require("../models/EmergencyContact");
const PoliceAlert = require("../models/PoliceAlert");
const HospitalProfile = require("../models/HospitalProfile");
const HospitalCase = require("../models/HospitalCase");
const PoliceProfile = require("../models/PoliceProfile");
const User = require("../models/User");

const {
    sendPoliceAlertToUser,
    sendAdminPoliceAlert
} = require("../utils/socket");

const sendMail = require("../utils/sendMail");
const createNotification = require("../utils/createNotification");

// ==========================================
// CONSTANTS
// ==========================================

const LOCATION_FRESHNESS_MS = 2 * 60 * 1000;
const EARTH_RADIUS_KM = 6371;

const TRANSACTION_OPTIONS = {
    readPreference: "primary",
    readConcern: {
        level: "snapshot"
    },
    writeConcern: {
        w: "majority"
    }
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[0-9a-fA-F]{24}$/.test(id)
    );
};

const getAuthenticatedUserId = (req) => {
    const userId = req.user?._id;

    return mongoose.isValidObjectId(userId)
        ? userId
        : null;
};

const isValidCoordinates = (latitude, longitude) => {
    return (
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
};

const isLocationFresh = (
    updatedAt,
    referenceTime = Date.now()
) => {
    const timestamp = new Date(updatedAt).getTime();

    if (!Number.isFinite(timestamp)) {
        return false;
    }

    const age = referenceTime - timestamp;

    return age >= 0 && age <= LOCATION_FRESHNESS_MS;
};

// ==========================================
// DUPLICATE KEY ERROR HELPERS
// ==========================================

const isActiveSosDuplicateError = (error) => {
    if (!error || error.code !== 11000) {
        return false;
    }

    const indexName = String(error.message || "");

    const keyPattern = error.keyPattern || {};
    const keyValue = error.keyValue || {};

    return (
        indexName.includes("unique_active_sos_per_user") ||
        (
            Object.keys(keyPattern).length === 1 &&
            Boolean(keyPattern.user) &&
            !keyPattern.sos
        ) ||
        (
            Object.keys(keyValue).length === 1 &&
            Boolean(keyValue.user) &&
            !keyValue.sos &&
            indexName.includes("user")
        )
    );
};

const isHospitalCaseDuplicateError = (error) => {
    if (!error || error.code !== 11000) {
        return false;
    }

    return (
        Boolean(error.keyPattern?.sos) ||
        Boolean(error.keyValue?.sos) ||
        String(error.message || "").includes(
            "unique_hospital_case_per_sos"
        )
    );
};

// ==========================================
// DISTANCE CALCULATION
// ==========================================

const calculateDistance = (
    latitude1,
    longitude1,
    latitude2,
    longitude2
) => {
    const lat1 = (latitude1 * Math.PI) / 180;
    const lat2 = (latitude2 * Math.PI) / 180;

    const deltaLatitude =
        ((latitude2 - latitude1) * Math.PI) / 180;

    const deltaLongitude =
        ((longitude2 - longitude1) * Math.PI) / 180;

    const a =
        Math.sin(deltaLatitude / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(deltaLongitude / 2) ** 2;

    const safeA = Math.min(1, Math.max(0, a));

    const c =
        2 *
        Math.atan2(
            Math.sqrt(safeA),
            Math.sqrt(1 - safeA)
        );

    return EARTH_RADIUS_KM * c;
};

// ==========================================
// SAFE NOTIFICATIONS
// ==========================================

const notifySafely = async (
    userId,
    title,
    message,
    type,
    referenceId,
    referenceType
) => {
    try {
        if (!userId) {
            return;
        }

        await createNotification(
            userId,
            title,
            message,
            type,
            referenceId,
            referenceType
        );
    } catch (error) {
        console.error(
            "NOTIFICATION ERROR:",
            error.message
        );
    }
};

// ==========================================
// SAFE SOCKET NOTIFICATIONS
// ==========================================

const sendSocketSafely = (callback, ...args) => {
    try {
        if (typeof callback !== "function") {
            return;
        }

        callback(...args);
    } catch (error) {
        console.error(
            "SOCKET NOTIFICATION ERROR:",
            error.message
        );
    }
};

// ==========================================
// FIND NEAREST AVAILABLE POLICE OFFICER
// ==========================================

const findNearestPoliceOfficer = async (
    latitude,
    longitude,
    session
) => {
    const now = new Date();

    const locationCutoff = new Date(
        now.getTime() - LOCATION_FRESHNESS_MS
    );

    const availableProfiles = await PoliceProfile.find({
        isAvailable: true
    })
        .populate({
            path: "user",
            match: {
                role: "police",
                policeApprovalStatus: "Approved"
            },
            select: "_id name email role policeApprovalStatus"
        })
        .session(session);

    const eligibleProfiles = availableProfiles.filter(
        (profile) => profile.user
    );

    if (eligibleProfiles.length === 0) {
        return null;
    }

    const policeIds = eligibleProfiles.map(
        (profile) => profile.user._id
    );

    const policeLocations = await LocationModel.find({
        user: {
            $in: policeIds
        },
        updatedAt: {
            $gte: locationCutoff,
            $lte: now
        }
    })
        .session(session)
        .lean();

    const locationMap = new Map();

    policeLocations.forEach((location) => {
        const userKey = location.user.toString();
        const existingLocation = locationMap.get(userKey);

        if (
            !existingLocation ||
            new Date(location.updatedAt) >
            new Date(existingLocation.updatedAt)
        ) {
            locationMap.set(userKey, location);
        }
    });

    let nearestOfficer = null;
    let shortestDistance = Infinity;

    for (const profile of eligibleProfiles) {
        const police = profile.user;

        const policeLocation = locationMap.get(
            police._id.toString()
        );

        if (!policeLocation) {
            continue;
        }

        if (
            !isValidCoordinates(
                policeLocation.latitude,
                policeLocation.longitude
            ) ||
            !isLocationFresh(
                policeLocation.updatedAt,
                now.getTime()
            )
        ) {
            continue;
        }

        const distance = calculateDistance(
            latitude,
            longitude,
            policeLocation.latitude,
            policeLocation.longitude
        );

        if (distance < shortestDistance) {
            shortestDistance = distance;

            nearestOfficer = {
                user: police,
                profile,
                distance
            };
        }
    }

    return nearestOfficer;
};

// ==========================================
// CREATE OR GET LINKED HOSPITAL CASE
// ==========================================

const createOrGetHospitalCase = async ({
    patientId,
    hospitalId,
    sosId,
    latitude,
    longitude
}) => {
    const existingCase = await HospitalCase.findOne({
        sos: sosId
    });

    if (existingCase) {
        if (
            existingCase.patient.toString() !==
            patientId.toString()
        ) {
            throw new Error(
                "HOSPITAL_CASE_PATIENT_MISMATCH"
            );
        }

        return {
            hospitalCase: existingCase,
            created: false
        };
    }

    try {
        const hospitalCase = new HospitalCase({
            patient: patientId,
            hospital: hospitalId,
            sos: sosId,
            emergencyType: "Medical Emergency",
            description:
                "Emergency SOS triggered by the user. Immediate medical assistance may be required.",
            severity: "Critical",
            location: {
                latitude,
                longitude,
                address: ""
            },
            status: "Pending"
        });

        await hospitalCase.save();

        return {
            hospitalCase,
            created: true
        };
    } catch (error) {
        if (!isHospitalCaseDuplicateError(error)) {
            throw error;
        }

        const existingCase = await HospitalCase.findOne({
            sos: sosId
        });

        if (!existingCase) {
            throw error;
        }

        if (
            existingCase.patient.toString() !==
            patientId.toString()
        ) {
            throw new Error(
                "HOSPITAL_CASE_PATIENT_MISMATCH"
            );
        }

        return {
            hospitalCase: existingCase,
            created: false
        };
    }
};

// ==========================================
// CREATE SOS
// ==========================================

const createSos = async (req, res) => {
    let session;

    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        let sos = null;
        let policeAlert = null;
        let nearestPolice = null;
        let existingActiveSOS = null;

        let latitude = null;
        let longitude = null;

        const referenceTime = Date.now();

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            sos = null;
            policeAlert = null;
            nearestPolice = null;
            existingActiveSOS = null;

            // ----------------------------------
            // CHECK EXISTING ACTIVE SOS
            // ----------------------------------

            existingActiveSOS = await Sos.findOne({
                user: userId,
                status: "active"
            }).session(session);

            if (existingActiveSOS) {
                return;
            }

            // ----------------------------------
            // GET LATEST USER LOCATION
            // ----------------------------------

            const latestLocation = await LocationModel.findOne({
                user: userId
            })
                .sort({
                    updatedAt: -1
                })
                .session(session)
                .lean();

            if (!latestLocation) {
                throw new Error("USER_LOCATION_MISSING");
            }

            if (
                !isLocationFresh(
                    latestLocation.updatedAt,
                    referenceTime
                )
            ) {
                throw new Error("USER_LOCATION_STALE");
            }

            latitude = latestLocation.latitude;
            longitude = latestLocation.longitude;

            if (!isValidCoordinates(latitude, longitude)) {
                throw new Error("USER_LOCATION_INVALID");
            }

            // ----------------------------------
            // FIND NEAREST AVAILABLE POLICE
            // ----------------------------------

            nearestPolice = await findNearestPoliceOfficer(
                latitude,
                longitude,
                session
            );

            const assignedPolice = nearestPolice
                ? nearestPolice.user._id
                : null;

            // ----------------------------------
            // CREATE SOS
            // ----------------------------------

            const newSOS = new Sos({
                user: userId,
                location: {
                    latitude,
                    longitude
                },
                message: "Emergency SOS Alert",
                status: "active",
                activatedAt: new Date()
            });

            await newSOS.save({
                session
            });

            // ----------------------------------
            // CREATE LINKED POLICE ALERT
            // ----------------------------------

            const newPoliceAlert = new PoliceAlert({
                user: userId,
                sos: newSOS._id,
                assignedPolice,
                assignedAt: assignedPolice
                    ? new Date()
                    : null,
                location: {
                    latitude,
                    longitude
                },
                message: "Emergency SOS Alert Generated",
                status: "pending"
            });

            await newPoliceAlert.save({
                session
            });

            sos = newSOS;
            policeAlert = newPoliceAlert;
        }, TRANSACTION_OPTIONS);

        // --------------------------------------
        // HANDLE EXISTING ACTIVE SOS
        // --------------------------------------

        if (existingActiveSOS) {
            return res.status(409).json({
                success: false,
                message: "SOS already active",
                sosId: existingActiveSOS._id
            });
        }

        if (!sos || !policeAlert) {
            throw new Error(
                "SOS transaction completed without creating required records"
            );
        }

        const assignedPolice = nearestPolice
            ? nearestPolice.user._id
            : null;

        console.log("SOS CREATED:", sos._id);
        console.log("POLICE ALERT CREATED:", policeAlert._id);

        // --------------------------------------
        // NOTIFY USER
        // --------------------------------------

        await notifySafely(
            userId,
            "Emergency SOS Activated",
            "Your SOS alert has been activated successfully. Emergency assistance is being coordinated.",
            "SOS",
            sos._id,
            "SOS"
        );

        // --------------------------------------
        // PREPARE SOCKET ALERT
        // --------------------------------------

        const alertPayload = {
            type: "SOS",
            title: "🚨 Emergency SOS Alert",
            message: "A user has triggered SOS",
            alertId: policeAlert._id.toString(),
            sosId: sos._id.toString(),
            userId: userId.toString(),
            assignedPolice: assignedPolice
                ? assignedPolice.toString()
                : null,
            policeDistance: nearestPolice
                ? Number(nearestPolice.distance.toFixed(2))
                : null,
            location: {
                latitude,
                longitude
            },
            status: policeAlert.status,
            createdAt: policeAlert.createdAt
        };

        // --------------------------------------
        // NOTIFY ASSIGNED POLICE
        // --------------------------------------

        if (assignedPolice) {
            sendSocketSafely(
                sendPoliceAlertToUser,
                assignedPolice,
                alertPayload
            );

            await notifySafely(
                assignedPolice,
                "New SOS Alert Assigned",
                "A nearby user has triggered an emergency SOS. Please check your police dashboard immediately.",
                "SOS",
                policeAlert._id,
                "POLICE_ALERT"
            );

            await notifySafely(
                userId,
                "Police Officer Assigned",
                "A nearby police officer has been assigned to your emergency alert.",
                "SOS",
                policeAlert._id,
                "POLICE_ALERT"
            );
        } else {
            console.log(
                "No automatic police assignment. Admin action required."
            );
        }

        // --------------------------------------
        // NOTIFY ADMINS
        // --------------------------------------

        sendSocketSafely(
            sendAdminPoliceAlert,
            alertPayload
        );

        try {
            const admins = await User.find({
                role: "admin"
            }).select("_id");

            const adminTitle = assignedPolice
                ? "New Emergency SOS"
                : "Unassigned Emergency SOS";

            const adminMessage = assignedPolice
                ? "A user has triggered an emergency SOS. A police officer has been automatically assigned. Please monitor the alert."
                : "A new SOS alert has no automatically assigned police officer. Please assign an officer manually.";

            await Promise.allSettled(
                admins.map((admin) =>
                    notifySafely(
                        admin._id,
                        adminTitle,
                        adminMessage,
                        "SOS",
                        policeAlert._id,
                        "POLICE_ALERT"
                    )
                )
            );
        } catch (adminError) {
            console.error(
                "ADMIN SOS NOTIFICATION ERROR:",
                adminError
            );
        }

        // --------------------------------------
        // FIND NEAREST AVAILABLE HOSPITAL
        // --------------------------------------

        let hospitalCase = null;
        let assignedHospital = null;
        let hospitalDistance = null;
        let hospitalCaseCreated = false;

        try {
            const availableHospitals =
                await HospitalProfile.find({
                    emergencyAvailable: true,
                    latitude: {
                        $ne: null
                    },
                    longitude: {
                        $ne: null
                    }
                }).populate({
                    path: "user",
                    match: {
                        role: "hospital"
                    },
                    select: "_id name email role"
                });

            let shortestDistance = Infinity;

            for (const hospital of availableHospitals) {
                if (!hospital.user) {
                    continue;
                }

                if (
                    !isValidCoordinates(
                        hospital.latitude,
                        hospital.longitude
                    )
                ) {
                    continue;
                }

                const distance = calculateDistance(
                    latitude,
                    longitude,
                    hospital.latitude,
                    hospital.longitude
                );

                if (distance < shortestDistance) {
                    shortestDistance = distance;
                    assignedHospital = hospital;
                    hospitalDistance = distance;
                }
            }

            // ----------------------------------
            // CREATE OR GET HOSPITAL CASE
            // ----------------------------------

            if (assignedHospital) {
                const hospitalUserId =
                    assignedHospital.user._id;

                const result = await createOrGetHospitalCase({
                    patientId: userId,
                    hospitalId: hospitalUserId,
                    sosId: sos._id,
                    latitude,
                    longitude
                });

                hospitalCase = result.hospitalCase;
                hospitalCaseCreated = result.created;

                assignedHospital = hospitalCase.hospital;

                console.log(
                    hospitalCaseCreated
                        ? "HOSPITAL CASE CREATED:"
                        : "EXISTING HOSPITAL CASE FOUND:",
                    hospitalCase._id
                );

                // ----------------------------------
                // NOTIFY HOSPITAL FOR NEW CASE
                // ----------------------------------

                if (hospitalCaseCreated) {
                    await notifySafely(
                        hospitalUserId,
                        "Emergency Hospital Case",
                        "A critical emergency case has been assigned to your hospital from an SOS alert.",
                        "HOSPITAL_CASE",
                        hospitalCase._id,
                        "HOSPITAL_CASE"
                    );
                }
            } else {
                console.log(
                    "No emergency-available hospital found"
                );
            }
        } catch (hospitalError) {
            console.error(
                "HOSPITAL CASE ERROR:",
                hospitalError
            );
        }

        // --------------------------------------
        // GOOGLE MAPS LINK
        // --------------------------------------

        const mapLink =
            `https://www.google.com/maps?q=${latitude},${longitude}`;

        // --------------------------------------
        // GET EMERGENCY CONTACTS
        // --------------------------------------

        let emergencyContacts = [];

        try {
            emergencyContacts = await EmergencyContact.find({
                user: userId
            });
        } catch (contactError) {
            console.error(
                "EMERGENCY CONTACT FETCH ERROR:",
                contactError
            );
        }

        // --------------------------------------
        // SEND EMERGENCY EMAILS
        // --------------------------------------

        const emailTasks = emergencyContacts
            .filter((contact) => contact.email)
            .map(async (contact) => {
                try {
                    await sendMail({
                        to: contact.email,
                        subject:
                            "Emergency SOS Alert - SecureCircle",
                        text: `
Emergency SOS Triggered

A user needs immediate help.

Latitude: ${latitude}
Longitude: ${longitude}

Google Maps:
${mapLink}

Please respond immediately.

SecureCircle Safety System
                        `
                    });
                } catch (emailError) {
                    console.error(
                        "EMERGENCY EMAIL ERROR:",
                        emailError.message
                    );
                }
            });

        await Promise.allSettled(emailTasks);

        // --------------------------------------
        // SUCCESS RESPONSE
        // --------------------------------------

        return res.status(201).json({
            success: true,
            message: "SOS created successfully",
            data: {
                sos,
                policeAlert,
                assignedPolice: assignedPolice
                    ? {
                        _id: assignedPolice,
                        name: nearestPolice.user.name,
                        distance: Number(
                            nearestPolice.distance.toFixed(2)
                        )
                    }
                    : null,
                mapLink,
                hospitalCaseId: hospitalCase
                    ? hospitalCase._id
                    : null,
                assignedHospital: hospitalCase
                    ? hospitalCase.hospital
                    : null,
                hospitalDistance:
                    hospitalDistance !== null
                        ? Number(hospitalDistance.toFixed(2))
                        : null
            }
        });
    } catch (error) {
        console.error("SOS ERROR:", error);

        if (error.message === "USER_LOCATION_MISSING") {
            return res.status(404).json({
                success: false,
                message: "Please enable live location first"
            });
        }

        if (error.message === "USER_LOCATION_STALE") {
            return res.status(400).json({
                success: false,
                message:
                    "Your live location is outdated. Please refresh your location and try again."
            });
        }

        if (error.message === "USER_LOCATION_INVALID") {
            return res.status(400).json({
                success: false,
                message: "Invalid location data"
            });
        }

        // --------------------------------------
        // HANDLE ONLY ACTIVE SOS UNIQUE INDEX
        // --------------------------------------

        if (isActiveSosDuplicateError(error)) {
            try {
                const existingSOS = await Sos.findOne({
                    user: req.user._id,
                    status: "active"
                }).select("_id");

                if (existingSOS) {
                    return res.status(409).json({
                        success: false,
                        message: "An active SOS already exists",
                        sosId: existingSOS._id
                    });
                }
            } catch (lookupError) {
                console.error(
                    "ACTIVE SOS LOOKUP ERROR:",
                    lookupError
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create SOS"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ==========================================
// GET ACTIVE SOS
// ==========================================

const getActiveSos = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const sos = await Sos.findOne({
            user: userId,
            status: "active"
        }).sort({
            createdAt: -1
        });

        if (!sos) {
            return res.status(200).json({
                success: true,
                active: false,
                sos: null,
                message: "No active SOS"
            });
        }

        return res.status(200).json({
            success: true,
            active: true,
            sos
        });
    } catch (error) {
        console.error("GET ACTIVE SOS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch active SOS"
        });
    }
};

// ==========================================
// CANCEL SOS
// ==========================================

const cancelSos = async (req, res) => {
    let session;

    try {
        const userId = getAuthenticatedUserId(req);
        const sosId = req.params.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (!isValidObjectId(sosId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid SOS ID"
            });
        }

        let sos = null;
        let existingSOS = null;
        let cancelledAlerts = [];

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            sos = null;
            existingSOS = null;
            cancelledAlerts = [];

            // ----------------------------------
            // CANCEL USER-OWNED ACTIVE SOS
            // ----------------------------------

            sos = await Sos.findOneAndUpdate(
                {
                    _id: sosId,
                    user: userId,
                    status: "active"
                },
                {
                    $set: {
                        status: "cancelled",
                        closedAt: new Date()
                    }
                },
                {
                    session,
                    returnDocument: "after",
                    runValidators: true
                }
            );

            if (!sos) {
                existingSOS = await Sos.findOne({
                    _id: sosId,
                    user: userId
                })
                    .select("_id status")
                    .session(session);

                return;
            }

            // ----------------------------------
            // GET LINKED ACTIVE POLICE ALERTS
            // ----------------------------------

            const linkedAlerts = await PoliceAlert.find({
                sos: sos._id,
                user: userId,
                status: {
                    $in: ["pending", "accepted"]
                }
            })
                .select("_id assignedPolice status")
                .session(session);

            // ----------------------------------
            // CANCEL LINKED POLICE ALERTS
            // ----------------------------------

            if (linkedAlerts.length > 0) {
                await PoliceAlert.updateMany(
                    {
                        _id: {
                            $in: linkedAlerts.map(
                                (alert) => alert._id
                            )
                        },
                        sos: sos._id,
                        user: userId,
                        status: {
                            $in: ["pending", "accepted"]
                        }
                    },
                    {
                        $set: {
                            status: "cancelled",
                            message: "SOS cancelled by the user"
                        }
                    },
                    {
                        session,
                        runValidators: true
                    }
                );

                cancelledAlerts = linkedAlerts;
            }
        }, TRANSACTION_OPTIONS);

        // --------------------------------------
        // HANDLE MISSING OR INACTIVE SOS
        // --------------------------------------

        if (!sos) {
            if (!existingSOS) {
                return res.status(404).json({
                    success: false,
                    message: "SOS not found"
                });
            }

            return res.status(409).json({
                success: false,
                message: "SOS is no longer active",
                status: existingSOS.status
            });
        }

        console.log(
            "SOS AND LINKED POLICE ALERTS CANCELLED:",
            sos._id
        );

        // --------------------------------------
        // NOTIFY SOS USER
        // --------------------------------------

        await notifySafely(
            userId,
            "SOS Cancelled",
            "Your emergency SOS has been cancelled successfully.",
            "SOS",
            sos._id,
            "SOS"
        );

        // --------------------------------------
        // NOTIFY ASSIGNED POLICE OFFICERS
        // --------------------------------------

        for (const alert of cancelledAlerts) {
            if (!alert.assignedPolice) {
                continue;
            }

            const policeId = alert.assignedPolice.toString();

            await notifySafely(
                policeId,
                "SOS Alert Cancelled",
                "The user has cancelled the SOS alert assigned to you.",
                "SOS",
                alert._id,
                "POLICE_ALERT"
            );

            sendSocketSafely(
                sendPoliceAlertToUser,
                policeId,
                {
                    type: "SOS_UPDATED",
                    title: "SOS Alert Cancelled",
                    message:
                        "The user has cancelled this emergency SOS alert.",
                    alertId: alert._id.toString(),
                    sosId: sos._id.toString(),
                    userId: userId.toString(),
                    assignedPolice: policeId,
                    status: "cancelled"
                }
            );
        }

        // --------------------------------------
        // NOTIFY ADMINS
        // --------------------------------------

        for (const alert of cancelledAlerts) {
            sendSocketSafely(
                sendAdminPoliceAlert,
                {
                    type: "SOS_UPDATED",
                    alertId: alert._id.toString(),
                    sosId: sos._id.toString(),
                    userId: userId.toString(),
                    assignedPolice: alert.assignedPolice
                        ? alert.assignedPolice.toString()
                        : null,
                    status: "cancelled"
                }
            );
        }

        try {
            const admins = await User.find({
                role: "admin"
            }).select("_id");

            await Promise.allSettled(
                admins.map((admin) =>
                    notifySafely(
                        admin._id,
                        "SOS Cancelled",
                        "A user has cancelled an active SOS alert.",
                        "SOS",
                        sos._id,
                        "SOS"
                    )
                )
            );
        } catch (adminError) {
            console.error(
                "ADMIN SOS CANCELLATION NOTIFICATION ERROR:",
                adminError
            );
        }

        return res.status(200).json({
            success: true,
            message:
                "SOS and linked police alert cancelled successfully",
            sos
        });
    } catch (error) {
        console.error("CANCEL SOS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel SOS"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ==========================================
// GET SOS HISTORY
// ==========================================

const getSosHistory = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const sos = await Sos.find({
            user: userId
        }).sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            sos
        });
    } catch (error) {
        console.error("SOS HISTORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch SOS history"
        });
    }
};

// ==========================================
// DELETE SOS HISTORY
// ==========================================

const deleteSos = async (req, res) => {
    let session;

    try {
        const userId = getAuthenticatedUserId(req);
        const sosId = req.params.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (!isValidObjectId(sosId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid SOS ID"
            });
        }

        let outcome = "not-found";

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            outcome = "not-found";

            const sos = await Sos.findOne({
                _id: sosId,
                user: userId
            }).session(session);

            if (!sos) {
                outcome = "not-found";
                return;
            }

            if (sos.status === "active") {
                outcome = "active";
                return;
            }

            // ----------------------------------
            // CHECK LINKED EMERGENCY RECORDS
            // ----------------------------------

            const [policeAlert, hospitalCase] =
                await Promise.all([
                    PoliceAlert.exists({
                        sos: sosId
                    }).session(session),

                    HospitalCase.exists({
                        sos: sosId
                    }).session(session)
                ]);

            if (policeAlert || hospitalCase) {
                outcome = "linked-records";
                return;
            }

            // ----------------------------------
            // DELETE NON-ACTIVE USER-OWNED SOS
            // ----------------------------------

            const result = await Sos.deleteOne(
                {
                    _id: sosId,
                    user: userId,
                    status: {
                        $ne: "active"
                    }
                },
                {
                    session
                }
            );

            outcome = result.deletedCount === 1
                ? "deleted"
                : "delete-failed";
        }, TRANSACTION_OPTIONS);

        // --------------------------------------
        // HANDLE DELETE RESULT
        // --------------------------------------

        if (outcome === "not-found") {
            return res.status(404).json({
                success: false,
                message: "SOS not found"
            });
        }

        if (outcome === "active") {
            return res.status(409).json({
                success: false,
                message:
                    "Cancel or resolve the active SOS before deletion"
            });
        }

        if (outcome === "linked-records") {
            return res.status(409).json({
                success: false,
                message:
                    "This SOS is linked to emergency records and cannot be deleted"
            });
        }

        if (outcome === "delete-failed") {
            return res.status(409).json({
                success: false,
                message: "SOS could not be deleted"
            });
        }

        console.log(
            "SOS DELETED SUCCESSFULLY:",
            sosId
        );

        return res.status(200).json({
            success: true,
            message: "SOS deleted successfully"
        });
    } catch (error) {
        console.error("DELETE SOS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete SOS"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ==========================================
// GET SOS BY ID
// ==========================================

const getSosById = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);
        const sosId = req.params.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (!isValidObjectId(sosId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid SOS ID"
            });
        }

        // --------------------------------------
        // FIND USER-OWNED SOS
        // --------------------------------------

        const sos = await Sos.findOne({
            _id: sosId,
            user: userId
        }).lean();

        if (!sos) {
            return res.status(404).json({
                success: false,
                message: "SOS not found"
            });
        }

        // --------------------------------------
        // GET LINKED POLICE ALERT
        // --------------------------------------

        const policeAlert = await PoliceAlert.findOne({
            sos: sosId,
            user: userId
        })
            .sort({
                createdAt: -1
            })
            .populate(
                "assignedPolice",
                "name email"
            )
            .lean();

        // --------------------------------------
        // GET LINKED HOSPITAL CASE
        // --------------------------------------

        const hospitalCase = await HospitalCase.findOne({
            sos: sosId,
            patient: userId
        })
            .sort({
                createdAt: -1
            })
            .populate(
                "hospital",
                "name email phone"
            )
            .populate(
                "resolvedBy",
                "name email"
            )
            .lean();

        return res.status(200).json({
            success: true,
            sos,
            policeAlert: policeAlert || null,
            hospitalCase: hospitalCase || null
        });
    } catch (error) {
        console.error("GET SOS BY ID ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch SOS details"
        });
    }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    createSos,
    getActiveSos,
    cancelSos,
    getSosHistory,
    deleteSos,
    getSosById
};
