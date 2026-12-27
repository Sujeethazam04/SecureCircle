
const mongoose = require("mongoose");

const PoliceAlert = require("../models/PoliceAlert");
const User = require("../models/User");
const PoliceProfile = require("../models/PoliceProfile");
const Location = require("../models/Location");
const Sos = require("../models/Sos");

const createNotification = require("../utils/createNotification");

const {
    sendPoliceAlertToUser,
    sendAdminPoliceAlert
} = require("../utils/socket");

// ==========================================
// CONSTANTS
// ==========================================

const LOCATION_MAX_AGE_MS = 2 * 60 * 1000;

const ASSIGNABLE_ALERT_STATUSES = [
    "pending",
    "accepted",
    "rejected"
];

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
// ADMIN AUTHORIZATION
// ==========================================

const isAdmin = (req) => {
    return (
        req.user &&
        req.user.role === "admin" &&
        mongoose.Types.ObjectId.isValid(
            req.user._id || req.user.id
        )
    );
};

// ==========================================
// OBJECT ID VALIDATION
// ==========================================

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[0-9a-fA-F]{24}$/.test(id) &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

// ==========================================
// LOCATION VALIDATION
// ==========================================

const hasFreshValidLocation = (
    location,
    now = Date.now()
) => {
    if (!location) {
        return false;
    }

    const {
        latitude,
        longitude,
        updatedAt
    } = location;

    if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        return false;
    }

    const timestamp = new Date(updatedAt).getTime();

    if (!Number.isFinite(timestamp)) {
        return false;
    }

    const locationAge = now - timestamp;

    return (
        locationAge >= 0 &&
        locationAge <= LOCATION_MAX_AGE_MS
    );
};

// ==========================================
// SAFE NOTIFICATION
// ==========================================

const notifySafely = async (
    userId,
    title,
    message,
    referenceId
) => {
    try {
        if (!userId) {
            return;
        }

        await createNotification(
            userId,
            title,
            message,
            "SOS",
            referenceId,
            "POLICE_ALERT"
        );
    } catch (error) {
        console.error(
            "SOS NOTIFICATION ERROR:",
            error.message
        );
    }
};

// ==========================================
// SAFE SOCKET EVENTS
// ==========================================

const emitSafely = (
    callback,
    args,
    eventName
) => {
    try {
        if (typeof callback !== "function") {
            return;
        }

        callback(...args);
    } catch (error) {
        console.error(
            `${eventName} SOCKET ERROR:`,
            error.message
        );
    }
};

// ==========================================
// GET ALL SOS ALERTS - ADMIN ONLY
// ==========================================

const getAdminPoliceAlerts = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        const alerts = await PoliceAlert.find({})
            .populate("user", "name email phone")
            .populate("sos")
            .populate("assignedPolice", "name email")
            .sort({
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: alerts.length,
            alerts
        });
    } catch (error) {
        console.error(
            "ADMIN SOS ALERTS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch SOS alerts"
        });
    }
};

// ==========================================
// GET ASSIGNABLE POLICE OFFICERS
// APPROVED + AVAILABLE + FRESH GPS
// ==========================================

const getAssignablePoliceOfficers = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        const now = Date.now();

        const officers = await User.find({
            role: "police",
            policeApprovalStatus: "Approved"
        })
            .select("_id name email")
            .sort({
                name: 1
            })
            .lean();

        const policeIds = officers.map(
            (officer) => officer._id
        );

        if (policeIds.length === 0) {
            return res.status(200).json({
                success: true,
                count: 0,
                officers: []
            });
        }

        const [profiles, locations] = await Promise.all([
            PoliceProfile.find({
                user: {
                    $in: policeIds
                },
                isAvailable: true
            })
                .select(
                    "user stationName badgeNumber isAvailable"
                )
                .lean(),

            Location.find({
                user: {
                    $in: policeIds
                },
                updatedAt: {
                    $gte: new Date(
                        now - LOCATION_MAX_AGE_MS
                    ),
                    $lte: new Date(now)
                }
            })
                .select(
                    "user latitude longitude accuracy updatedAt"
                )
                .sort({
                    updatedAt: -1
                })
                .lean()
        ]);

        const profileMap = new Map(
            profiles.map((profile) => [
                profile.user.toString(),
                profile
            ])
        );

        const locationMap = new Map();

        locations.forEach((location) => {
            const officerId = location.user.toString();

            if (!locationMap.has(officerId)) {
                locationMap.set(officerId, location);
            }
        });

        const result = officers
            .filter((officer) => {
                const officerId = officer._id.toString();

                if (!profileMap.has(officerId)) {
                    return false;
                }

                const location = locationMap.get(officerId);

                return hasFreshValidLocation(
                    location,
                    now
                );
            })
            .map((officer) => {
                const officerId = officer._id.toString();

                const profile = profileMap.get(officerId);
                const location = locationMap.get(officerId);

                return {
                    ...officer,
                    stationName: profile.stationName || "",
                    badgeNumber: profile.badgeNumber || "",
                    isAvailable: true,
                    location: {
                        latitude: location.latitude,
                        longitude: location.longitude,
                        accuracy: location.accuracy,
                        updatedAt: location.updatedAt
                    }
                };
            });

        return res.status(200).json({
            success: true,
            count: result.length,
            officers: result
        });
    } catch (error) {
        console.error(
            "ASSIGNABLE POLICE ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignable police officers"
        });
    }
};

// ==========================================
// MANUAL ASSIGN / REASSIGN SOS
// ADMIN ONLY
// TRANSACTIONAL ASSIGNMENT
// ==========================================

const assignPoliceToAlert = async (req, res) => {
    let session;

    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        const { id } = req.params;
        const { policeId } = req.body;

        // --------------------------------------
        // VALIDATE IDS
        // --------------------------------------

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid police alert ID"
            });
        }

        if (!isValidObjectId(policeId)) {
            return res.status(400).json({
                success: false,
                message: "Valid police officer ID is required"
            });
        }

        // --------------------------------------
        // TRANSACTION RESULT
        // --------------------------------------

        let transactionError = null;
        let assignedAlert = null;
        let previousPoliceId = null;
        let officer = null;

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            transactionError = null;
            assignedAlert = null;
            previousPoliceId = null;
            officer = null;

            const now = Date.now();

            // ----------------------------------
            // VERIFY ALERT
            // ----------------------------------

            const alert = await PoliceAlert.findById(id)
                .session(session);

            if (!alert) {
                transactionError = {
                    statusCode: 404,
                    message: "Police alert not found"
                };

                return;
            }

            if (
                !ASSIGNABLE_ALERT_STATUSES.includes(
                    alert.status
                )
            ) {
                transactionError = {
                    statusCode: 409,
                    message:
                        "This SOS alert cannot be assigned or reassigned"
                };

                return;
            }

            // ----------------------------------
            // VERIFY LINKED SOS REFERENCES
            // ----------------------------------

            if (!alert.sos || !alert.user) {
                transactionError = {
                    statusCode: 409,
                    message:
                        "Police alert has an invalid SOS or user reference"
                };

                return;
            }

            // ----------------------------------
            // VERIFY LINKED SOS IS ACTIVE
            // ----------------------------------

            const activeSOS = await Sos.findOne({
                _id: alert.sos,
                user: alert.user,
                status: "active"
            }).session(session);

            if (!activeSOS) {
                transactionError = {
                    statusCode: 409,
                    message:
                        "Linked SOS is missing or no longer active. This alert cannot be assigned."
                };

                return;
            }

            // ----------------------------------
            // VERIFY APPROVED POLICE OFFICER
            // ----------------------------------

            officer = await User.findOne({
                _id: policeId,
                role: "police",
                policeApprovalStatus: "Approved"
            })
                .select("_id name email")
                .session(session);

            if (!officer) {
                transactionError = {
                    statusCode: 400,
                    message:
                        "Selected police officer is not approved"
                };

                return;
            }

            // ----------------------------------
            // VERIFY OFFICER AVAILABILITY
            // ----------------------------------

            const profile = await PoliceProfile.findOne({
                user: officer._id,
                isAvailable: true
            })
                .select("_id user isAvailable")
                .session(session);

            if (!profile) {
                transactionError = {
                    statusCode: 400,
                    message:
                        "Selected police officer is currently unavailable"
                };

                return;
            }

            // ----------------------------------
            // VERIFY FRESH GPS LOCATION
            // ----------------------------------

            const location = await Location.findOne({
                user: officer._id
            })
                .select(
                    "latitude longitude accuracy updatedAt"
                )
                .sort({
                    updatedAt: -1
                })
                .session(session)
                .lean();

            if (!hasFreshValidLocation(location, now)) {
                transactionError = {
                    statusCode: 400,
                    message:
                        "Selected police officer does not have a valid recent GPS location"
                };

                return;
            }

            // ----------------------------------
            // CHECK EXISTING ASSIGNMENT
            // ----------------------------------

            previousPoliceId = alert.assignedPolice
                ? alert.assignedPolice.toString()
                : null;

            if (
                previousPoliceId === officer._id.toString()
            ) {
                transactionError = {
                    statusCode: 400,
                    message:
                        "This officer is already assigned to the alert"
                };

                return;
            }

            // ----------------------------------
            // ATOMIC ALERT ASSIGNMENT
            // ----------------------------------

            assignedAlert = await PoliceAlert.findOneAndUpdate(
                {
                    _id: alert._id,
                    user: alert.user,
                    sos: alert.sos,
                    status: alert.status,
                    assignedPolice: alert.assignedPolice || null
                },
                {
                    $set: {
                        assignedPolice: officer._id,
                        assignedAt: new Date(now),
                        status: "pending"
                    }
                },
                {
                    session,
                    returnDocument: "after",
                    runValidators: true
                }
            );

            if (!assignedAlert) {
                transactionError = {
                    statusCode: 409,
                    message:
                        "SOS alert was modified by another request. Refresh and try again."
                };
            }
        }, TRANSACTION_OPTIONS);

        // --------------------------------------
        // HANDLE TRANSACTION VALIDATION ERRORS
        // --------------------------------------

        if (transactionError) {
            return res.status(
                transactionError.statusCode
            ).json({
                success: false,
                message: transactionError.message
            });
        }

        if (!assignedAlert || !officer) {
            return res.status(409).json({
                success: false,
                message:
                    "Police assignment could not be completed. Please refresh and try again."
            });
        }

        // --------------------------------------
        // TRANSACTION COMMITTED
        // POPULATE UPDATED ALERT
        // --------------------------------------

        const populatedAlert = await PoliceAlert.findById(
            assignedAlert._id
        )
            .populate("user", "name email phone")
            .populate("sos")
            .populate("assignedPolice", "name email");

        // --------------------------------------
        // NOTIFY PREVIOUS OFFICER
        // --------------------------------------

        if (previousPoliceId) {
            await notifySafely(
                previousPoliceId,
                "SOS Assignment Changed",
                "An administrator has reassigned this emergency alert to another police officer.",
                assignedAlert._id
            );
        }

        // --------------------------------------
        // NOTIFY NEW OFFICER
        // --------------------------------------

        await notifySafely(
            officer._id,
            "New SOS Alert Assigned",
            "An administrator has assigned an emergency SOS alert to you. Please check your police dashboard.",
            assignedAlert._id
        );

        // --------------------------------------
        // REAL-TIME POLICE EVENT
        // --------------------------------------

        emitSafely(
            sendPoliceAlertToUser,
            [
                officer._id,
                {
                    type: "SOS",
                    title: "Emergency SOS Alert Assigned",
                    message:
                        "An administrator has assigned an emergency SOS alert to you.",
                    alertId: assignedAlert._id.toString(),
                    sosId: assignedAlert.sos.toString(),
                    userId: assignedAlert.user.toString(),
                    assignedPolice: officer._id.toString(),
                    status: assignedAlert.status,
                    createdAt: assignedAlert.createdAt
                }
            ],
            "POLICE ALERT"
        );

        // --------------------------------------
        // NOTIFY SOS USER
        // --------------------------------------

        await notifySafely(
            assignedAlert.user,
            "Police Officer Assigned",
            "A police officer has been assigned to your emergency SOS alert.",
            assignedAlert._id
        );

        // --------------------------------------
        // REFRESH ADMIN DASHBOARD
        // --------------------------------------

        emitSafely(
            sendAdminPoliceAlert,
            [
                {
                    type: "SOS_UPDATED",
                    alertId: assignedAlert._id.toString(),
                    status: assignedAlert.status,
                    assignedPolice: officer._id.toString()
                }
            ],
            "ADMIN POLICE ALERT"
        );

        // --------------------------------------
        // SUCCESS RESPONSE
        // --------------------------------------

        return res.status(200).json({
            success: true,
            message: "Police officer assigned successfully",
            alert: populatedAlert
        });
    } catch (error) {
        console.error(
            "ASSIGN POLICE ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to assign police officer"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getAdminPoliceAlerts,
    getAssignablePoliceOfficers,
    assignPoliceToAlert
};
