
const mongoose = require("mongoose");

const User = require("../models/User");
const PoliceProfile = require("../models/PoliceProfile");
const Location = require("../models/Location");
const LawyerProfile = require("../models/LawyerProfile");

// ==========================================
// CONSTANTS
// ==========================================

const LOCATION_FRESHNESS_MS = 2 * 60 * 1000;
const LOCATION_FRESHNESS_SECONDS = 120;

// ==========================================
// GET APPROVED LAWYERS FOR ASSIGNMENT
// ==========================================

const getAllLawyers = async (req, res) => {
    try {
        const lawyers = await User.find({
            role: "lawyer",
            lawyerApprovalStatus: "Approved"
        })
            .select("_id name email phone profileImage role lawyerApprovalStatus")
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: lawyers.length,
            lawyers
        });
    } catch (error) {
        console.error("GET APPROVED LAWYERS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch approved lawyers"
        });
    }
};

// ==========================================
// GET ALL REGISTERED LAWYERS WITH PROFILES
// ==========================================

const getAllRegisteredLawyers = async (req, res) => {
    try {
        const lawyers = await User.find({
            role: "lawyer"
        })
            .select(
                "_id name email phone profileImage role lawyerApprovalStatus createdAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        if (lawyers.length === 0) {
            return res.status(200).json({
                success: true,
                count: 0,
                completedProfiles: 0,
                incompleteProfiles: 0,
                lawyers: []
            });
        }

        const lawyerIds = lawyers.map((lawyer) => lawyer._id);

        const profiles = await LawyerProfile.find({
            lawyer: { $in: lawyerIds }
        })
            .select(
                "lawyer name email phone barCouncilNumber licenseNumber specialization experience qualification address city state pincode bio profileCompleted"
            )
            .lean();

        const profileMap = new Map(
            profiles.map((profile) => [
                profile.lawyer.toString(),
                profile
            ])
        );

        const registeredLawyers = lawyers.map((lawyer) => {
            const profile = profileMap.get(lawyer._id.toString()) || null;

            return {
                ...lawyer,
                lawyerApprovalStatus:
                    lawyer.lawyerApprovalStatus || "Pending",
                lawyerProfile: profile
                    ? {
                        name: profile.name || "",
                        email: profile.email || "",
                        phone: profile.phone || "",
                        barCouncilNumber: profile.barCouncilNumber || "",
                        licenseNumber: profile.licenseNumber || "",
                        specialization: profile.specialization || "",
                        experience: profile.experience ?? 0,
                        qualification: profile.qualification || "",
                        address: profile.address || "",
                        city: profile.city || "",
                        state: profile.state || "",
                        pincode: profile.pincode || "",
                        bio: profile.bio || "",
                        profileCompleted:
                            profile.profileCompleted === true
                    }
                    : null,
                hasLawyerProfile: Boolean(profile),
                profileCompleted:
                    profile?.profileCompleted === true
            };
        });

        const completedProfiles = registeredLawyers.filter(
            (lawyer) => lawyer.profileCompleted
        ).length;

        return res.status(200).json({
            success: true,
            count: registeredLawyers.length,
            completedProfiles,
            incompleteProfiles:
                registeredLawyers.length - completedProfiles,
            lawyers: registeredLawyers
        });
    } catch (error) {
        console.error("GET ALL REGISTERED LAWYERS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch registered lawyers"
        });
    }
};

// ==========================================
// GET ADMIN PROFILE
// ==========================================

const getAdminProfile = async (req, res) => {
    try {
        const admin = await User.findOne({
            _id: req.user._id,
            role: "admin"
        }).select("-password -otp -otpExpiry");

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            admin
        });
    } catch (error) {
        console.error("GET ADMIN PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch admin profile"
        });
    }
};

// ==========================================
// UPDATE ADMIN PROFILE
// ==========================================

const updateAdminProfile = async (req, res) => {
    try {
        const { name, phone, profileImage } = req.body;
        const updates = {};

        if (
            name !== undefined &&
            (typeof name !== "string" || !name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Name cannot be empty"
            });
        }

        if (phone !== undefined && typeof phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Phone must be a string"
            });
        }

        if (
            profileImage !== undefined &&
            typeof profileImage !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Profile image must be a string"
            });
        }

        if (name !== undefined) updates.name = name.trim();
        if (phone !== undefined) updates.phone = phone.trim();

        if (profileImage !== undefined) {
            updates.profileImage = profileImage.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No profile changes provided"
            });
        }

        const admin = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                role: "admin"
            },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        ).select("-password -otp -otpExpiry");

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Admin profile updated successfully",
            admin
        });
    } catch (error) {
        console.error("UPDATE ADMIN PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update admin profile"
        });
    }
};

// ==========================================
// GET PENDING POLICE
// ==========================================

const getPendingPolice = async (req, res) => {
    try {
        const police = await User.find({
            role: "police",
            $or: [
                { policeApprovalStatus: "Pending" },
                { policeApprovalStatus: { $exists: false } },
                { policeApprovalStatus: null }
            ]
        })
            .select(
                "_id name email phone profileImage role policeApprovalStatus createdAt"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: police.length,
            police
        });
    } catch (error) {
        console.error("GET PENDING POLICE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch pending police accounts"
        });
    }
};

// ==========================================
// GET PENDING LAWYERS
// ==========================================

const getPendingLawyers = async (req, res) => {
    try {
        const lawyers = await User.find({
            role: "lawyer",
            $or: [
                { lawyerApprovalStatus: "Pending" },
                { lawyerApprovalStatus: "Not Required" },
                { lawyerApprovalStatus: { $exists: false } },
                { lawyerApprovalStatus: null }
            ]
        })
            .select(
                "_id name email phone profileImage role lawyerApprovalStatus createdAt"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: lawyers.length,
            lawyers
        });
    } catch (error) {
        console.error("GET PENDING LAWYERS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch pending lawyer accounts"
        });
    }
};

// ==========================================
// GET APPROVED POLICE DUTY OVERVIEW
// ==========================================

const getPoliceDutyOverview = async (req, res) => {
    try {
        const policeUsers = await User.find({
            role: "police",
            policeApprovalStatus: "Approved"
        })
            .select("_id name email phone profileImage policeApprovalStatus")
            .sort({ name: 1 })
            .lean();

        if (policeUsers.length === 0) {
            return res.status(200).json({
                success: true,
                count: 0,
                onDutyCount: 0,
                offDutyCount: 0,
                freshLocationCount: 0,
                locationFreshnessLimitSeconds:
                    LOCATION_FRESHNESS_SECONDS,
                police: []
            });
        }

        const policeIds = policeUsers.map((officer) => officer._id);

        const [profiles, locations] = await Promise.all([
            PoliceProfile.find({
                user: { $in: policeIds }
            }).lean(),

            Location.find({
                user: { $in: policeIds }
            })
                .sort({
                    user: 1,
                    updatedAt: -1,
                    _id: -1
                })
                .lean()
        ]);

        const profileMap = new Map(
            profiles.map((profile) => [
                profile.user.toString(),
                profile
            ])
        );

        // ==========================================
        // KEEP LATEST LOCATION PER OFFICER
        // ==========================================

        const locationMap = new Map();

        for (const location of locations) {
            if (!location.user) {
                continue;
            }

            const officerId = location.user.toString();

            if (!locationMap.has(officerId)) {
                locationMap.set(officerId, location);
            }
        }

        const now = Date.now();

        const police = policeUsers.map((officer) => {
            const officerId = officer._id.toString();

            const profile = profileMap.get(officerId) || null;
            const location = locationMap.get(officerId) || null;

            const lastLocationUpdate = location?.updatedAt
                ? new Date(location.updatedAt)
                : null;

            const timestampMs = lastLocationUpdate
                ? lastLocationUpdate.getTime()
                : NaN;

            // ==========================================
            // VALIDATE LOCATION TIMESTAMP
            // ==========================================

            const validTimestamp =
                Number.isFinite(timestampMs) &&
                timestampMs <= now;

            const locationAgeMs = validTimestamp
                ? now - timestampMs
                : null;

            const locationFresh =
                locationAgeMs !== null &&
                locationAgeMs <= LOCATION_FRESHNESS_MS;

            // ==========================================
            // DUTY STATUS
            // ==========================================

            const isOnDuty = profile?.isAvailable === true;

            // ==========================================
            // VALIDATE GPS COORDINATES
            // ==========================================

            const hasValidCoordinates =
                location !== null &&
                typeof location.latitude === "number" &&
                typeof location.longitude === "number" &&
                Number.isFinite(location.latitude) &&
                Number.isFinite(location.longitude) &&
                location.latitude >= -90 &&
                location.latitude <= 90 &&
                location.longitude >= -180 &&
                location.longitude <= 180;

            // ==========================================
            // TRUST ONLY FRESH AND VALID GPS
            // ==========================================

            const hasTrustedCoordinates =
                hasValidCoordinates &&
                validTimestamp &&
                locationFresh;

            const mapsUrl = hasTrustedCoordinates
                ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
                : null;

            const ageInSeconds =
                locationAgeMs !== null
                    ? Math.floor(locationAgeMs / 1000)
                    : null;

            return {
                _id: officer._id,
                name: officer.name,
                email: officer.email,
                phone: officer.phone || "",
                profileImage: officer.profileImage || "",

                policeApprovalStatus: officer.policeApprovalStatus,

                profile: profile
                    ? {
                        stationName: profile.stationName || "",
                        badgeNumber: profile.badgeNumber || "",
                        city: profile.city || "",
                        address: profile.address || "",
                        assignedArea: profile.assignedArea || ""
                    }
                    : null,

                duty: {
                    isOnDuty,
                    status: isOnDuty ? "ON DUTY" : "OFF DUTY"
                },

                location: hasTrustedCoordinates
                    ? {
                        latitude: location.latitude,
                        longitude: location.longitude,
                        accuracy: location.accuracy ?? null,
                        lastUpdatedAt: lastLocationUpdate,
                        ageInSeconds,
                        isFresh: true,
                        mapsUrl
                    }
                    : {
                        latitude: null,
                        longitude: null,
                        accuracy: null,
                        lastUpdatedAt: validTimestamp
                            ? lastLocationUpdate
                            : null,
                        ageInSeconds,
                        isFresh: false,
                        mapsUrl: null
                    },

                // Only on-duty officers with fresh, trusted GPS
                // coordinates are eligible for automatic assignment.
                eligibleForAutoAssignment:
                    isOnDuty &&
                    locationFresh &&
                    hasTrustedCoordinates
            };
        });

        const onDutyCount = police.filter(
            (officer) => officer.duty.isOnDuty
        ).length;

        const offDutyCount = police.length - onDutyCount;

        const freshLocationCount = police.filter(
            (officer) => officer.location.isFresh
        ).length;

        return res.status(200).json({
            success: true,
            count: police.length,
            onDutyCount,
            offDutyCount,
            freshLocationCount,
            locationFreshnessLimitSeconds:
                LOCATION_FRESHNESS_SECONDS,
            police
        });
    } catch (error) {
        console.error("GET POLICE DUTY OVERVIEW ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police duty overview"
        });
    }
};

// ==========================================
// SHARED APPROVAL STATUS HELPER
// ==========================================

const updateApprovalStatus = async (req, res, role, status) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: `Invalid ${role} account ID`
            });
        }

        const statusField =
            role === "lawyer"
                ? "lawyerApprovalStatus"
                : "policeApprovalStatus";

        const pendingStatuses =
            role === "lawyer"
                ? [
                    { [statusField]: "Pending" },
                    { [statusField]: "Not Required" },
                    { [statusField]: { $exists: false } },
                    { [statusField]: null }
                ]
                : [
                    { [statusField]: "Pending" },
                    { [statusField]: { $exists: false } },
                    { [statusField]: null }
                ];

        const account = await User.findOneAndUpdate(
            {
                _id: id,
                role,
                $or: pendingStatuses
            },
            {
                $set: {
                    [statusField]: status
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select(
            "_id name email phone profileImage role policeApprovalStatus lawyerApprovalStatus createdAt"
        );

        if (account) {
            console.log(
                `${role.toUpperCase()} ${status.toUpperCase()}:`,
                account.email,
                account._id.toString()
            );

            return res.status(200).json({
                success: true,
                message:
                    status === "Approved"
                        ? `${role === "lawyer" ? "Lawyer" : "Police"} account approved successfully`
                        : `${role === "lawyer" ? "Lawyer" : "Police"} account rejected successfully`,
                [role]: account
            });
        }

        const existingAccount = await User.findOne({
            _id: id,
            role
        }).select(`_id ${statusField}`);

        if (!existingAccount) {
            return res.status(404).json({
                success: false,
                message: `${role === "lawyer" ? "Lawyer" : "Police"} account not found. Please refresh the list.`
            });
        }

        return res.status(409).json({
            success: false,
            message: `This account has already been reviewed. Current status: ${existingAccount[statusField] || "Not set"}. Please refresh the list.`
        });
    } catch (error) {
        console.error(
            `${role.toUpperCase()} APPROVAL ERROR:`,
            error
        );

        return res.status(500).json({
            success: false,
            message: `Failed to ${status === "Approved" ? "approve" : "reject"} ${role} account`
        });
    }
};

// ==========================================
// POLICE APPROVAL HANDLERS
// ==========================================

const approvePolice = async (req, res) => {
    return updateApprovalStatus(req, res, "police", "Approved");
};

const rejectPolice = async (req, res) => {
    return updateApprovalStatus(req, res, "police", "Rejected");
};

// ==========================================
// LAWYER APPROVAL HANDLERS
// ==========================================

const approveLawyer = async (req, res) => {
    return updateApprovalStatus(req, res, "lawyer", "Approved");
};

const rejectLawyer = async (req, res) => {
    return updateApprovalStatus(req, res, "lawyer", "Rejected");
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    getAllLawyers,
    getAdminProfile,
    updateAdminProfile,

    getPendingPolice,
    approvePolice,
    rejectPolice,

    getPendingLawyers,
    approveLawyer,
    rejectLawyer,

    getPoliceDutyOverview,
    getAllRegisteredLawyers
};
