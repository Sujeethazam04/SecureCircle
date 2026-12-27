
const mongoose = require("mongoose");

const PoliceProfile = require("../models/PoliceProfile");
const Complaint = require("../models/Complaint");
const User = require("../models/User");

const addHistory = require("../utils/addHistory");
const createNotification = require("../utils/createNotification");

// ==========================================
// CONSTANTS
// ==========================================

const ALLOWED_STATUSES = [
    "Accepted",
    "Under Investigation",
    "Resolved",
    "Rejected"
];

const COMPLAINT_STATUS_TRANSITIONS = {
    Pending: ["Rejected"],
    Accepted: [
        "Under Investigation",
        "Resolved",
        "Rejected"
    ],
    "Under Investigation": [
        "Resolved",
        "Rejected"
    ],
    Resolved: [],
    Rejected: []
};

const PROFILE_FIELDS = [
    "stationName",
    "phone",
    "city",
    "address",
    "assignedArea"
];

const PROFILE_LIMITS = {
    stationName: 150,
    phone: 20,
    city: 100,
    address: 500,
    assignedArea: 200
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id) &&
        /^[0-9a-fA-F]{24}$/.test(String(id));
};

const validateString = (value, field, required = false) => {
    if (value === undefined) {
        return { valid: true };
    }

    if (typeof value !== "string") {
        return {
            valid: false,
            message: `${field} must be a valid string`
        };
    }

    const trimmedValue = value.trim();

    if (required && !trimmedValue) {
        return {
            valid: false,
            message: `${field} is required`
        };
    }

    if (
        trimmedValue.length >
        (PROFILE_LIMITS[field] || 500)
    ) {
        return {
            valid: false,
            message: `${field} exceeds the allowed length`
        };
    }

    return {
        valid: true,
        value: trimmedValue
    };
};

const validateProfileData = (body, isUpdate = false) => {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        return {
            error: "Invalid request body"
        };
    }

    const unexpectedFields = Object.keys(body).filter(
        (field) => {
            const allowed = isUpdate
                ? PROFILE_FIELDS
                : [...PROFILE_FIELDS, "badgeNumber"];

            return !allowed.includes(field);
        }
    );

    if (unexpectedFields.length > 0) {
        return {
            error: "Request contains unsupported fields"
        };
    }

    const fields = {};

    for (const field of PROFILE_FIELDS) {
        if (body[field] === undefined) {
            continue;
        }

        const result = validateString(
            body[field],
            field,
            field === "stationName" && !isUpdate
        );

        if (!result.valid) {
            return { error: result.message };
        }

        fields[field] = result.value;
    }

    if (!isUpdate) {
        const badgeResult = validateString(
            body.badgeNumber,
            "badgeNumber",
            true
        );

        if (!badgeResult.valid) {
            return { error: badgeResult.message };
        }

        if (badgeResult.value.length > 100) {
            return {
                error: "Badge number exceeds the allowed length"
            };
        }

        fields.badgeNumber = badgeResult.value;

        if (!fields.stationName) {
            return {
                error: "Station name is required"
            };
        }

        if (!fields.badgeNumber) {
            return {
                error: "Badge number is required"
            };
        }
    }

    if (
        isUpdate &&
        Object.keys(fields).length === 0
    ) {
        return {
            error: "At least one field is required for update"
        };
    }

    return { fields };
};

// ==========================================
// VERIFY POLICE APPROVAL
// ==========================================

const isApprovedPolice = async (userId) => {
    if (!isValidObjectId(userId)) {
        return null;
    }

    return User.findOne({
        _id: userId,
        role: "police",
        policeApprovalStatus: "Approved"
    }).select("_id name email");
};

// ==========================================
// NOTIFY ADMINS ABOUT COMPLAINT STATUS
// ==========================================

const notifyAdminsAboutComplaintStatus = async (
    complaint,
    previousStatus,
    newStatus,
    police
) => {
    try {
        const admins = await User.find({
            role: "admin"
        }).select("_id name email");

        if (!admins.length) {
            return;
        }

        const isResolved = newStatus === "Resolved";

        const notificationType = isResolved
            ? "CASE_RESOLVED"
            : "COMPLAINT_STATUS";

        const notificationTitle = isResolved
            ? "Case Resolved"
            : "Complaint Status Updated";

        const policeName =
            police?.name ||
            police?.email ||
            "a Police Officer";

        const notificationMessage =
            `Complaint ${complaint._id} status changed from ` +
            `${previousStatus} to ${newStatus} by ${policeName}.`;

        const results = await Promise.allSettled(
            admins.map((admin) =>
                createNotification(
                    admin._id,
                    notificationTitle,
                    notificationMessage,
                    notificationType,
                    complaint._id,
                    "COMPLAINT"
                )
            )
        );

        results.forEach((result, index) => {
            if (result.status === "rejected") {
                console.error(
                    `ADMIN NOTIFICATION ERROR (${admins[index]._id}):`,
                    result.reason
                );
            }
        });
    } catch (error) {
        console.error(
            "ADMIN NOTIFICATION PROCESS ERROR:",
            error
        );
    }
};

// ==========================================
// NOTIFY COMPLAINT OWNER
// ==========================================

const notifyComplaintOwner = async (
    complaint,
    title,
    message
) => {
    if (!complaint.user) {
        return;
    }

    try {
        await createNotification(
            complaint.user,
            title,
            message,
            "COMPLAINT_STATUS",
            complaint._id,
            "COMPLAINT"
        );
    } catch (error) {
        console.error(
            "COMPLAINT OWNER NOTIFICATION ERROR:",
            error
        );
    }
};

// ==========================================
// CREATE POLICE PROFILE
// ==========================================

const createPoliceProfile = async (req, res) => {
    try {
        if (req.user?.role !== "police") {
            return res.status(403).json({
                success: false,
                message: "Police account required"
            });
        }

        const police = await isApprovedPolice(req.user._id);

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Your police account is not approved"
            });
        }

        const validation = validateProfileData(
            req.body || {}
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const existingProfile = await PoliceProfile.findOne({
            user: req.user._id
        });

        if (existingProfile) {
            return res.status(409).json({
                success: false,
                message: "Police profile already exists"
            });
        }

        const profile = await PoliceProfile.create({
            user: req.user._id,
            ...validation.fields
        });

        return res.status(201).json({
            success: true,
            message: "Police profile created",
            profile
        });
    } catch (error) {
        console.error("CREATE POLICE PROFILE ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Police profile or badge number already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid police profile details"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create police profile"
        });
    }
};

// ==========================================
// GET MY POLICE PROFILE
// ==========================================

const getMyPoliceProfile = async (req, res) => {
    try {
        if (req.user?.role !== "police") {
            return res.status(403).json({
                success: false,
                message: "Police account required"
            });
        }

        const profile = await PoliceProfile.findOne({
            user: req.user._id
        }).populate(
            "user",
            "name email phone role"
        );

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            profile
        });
    } catch (error) {
        console.error("GET MY POLICE PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police profile"
        });
    }
};

// ==========================================
// UPDATE POLICE PROFILE
// ==========================================

const updatePoliceProfile = async (req, res) => {
    try {
        if (req.user?.role !== "police") {
            return res.status(403).json({
                success: false,
                message: "Police account required"
            });
        }

        const police = await isApprovedPolice(req.user._id);

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Your police account is not approved"
            });
        }

        const validation = validateProfileData(
            req.body || {},
            true
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const profile = await PoliceProfile.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $set: validation.fields
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated",
            profile
        });
    } catch (error) {
        console.error("UPDATE POLICE PROFILE ERROR:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid police profile details"
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Police profile details already exist"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update police profile"
        });
    }
};

// ==========================================
// GET ASSIGNED COMPLAINTS
// ==========================================

const getAssignedComplaints = async (req, res) => {
    try {
        const police = await isApprovedPolice(req.user?._id);

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Approved police account required"
            });
        }

        const complaints = await Complaint.find({
            assignedPolice: police._id
        })
            .select("-lawyerReport")
            .populate("user", "name email phone")
            .populate("assignedPolice", "name email phone role")
            .populate(
                "investigationNotes.addedBy",
                "name email phone role"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: complaints.length,
            complaints
        });
    } catch (error) {
        console.error("GET ASSIGNED COMPLAINTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assigned complaints"
        });
    }
};

// ==========================================
// ACCEPT COMPLAINT
// ==========================================

const acceptComplaint = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const police = await isApprovedPolice(req.user?._id);

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Approved police account required"
            });
        }

        const complaint = await Complaint.findOneAndUpdate(
            {
                _id: req.params.id,
                assignedPolice: police._id,
                status: "Pending"
            },
            {
                $set: {
                    status: "Accepted"
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-lawyerReport");

        if (!complaint) {
            const existingComplaint = await Complaint.findById(
                req.params.id
            ).select("status assignedPolice");

            if (!existingComplaint) {
                return res.status(404).json({
                    success: false,
                    message: "Complaint not found"
                });
            }

            if (
                !existingComplaint.assignedPolice ||
                existingComplaint.assignedPolice.toString() !==
                    police._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "This complaint is not assigned to you"
                });
            }

            return res.status(409).json({
                success: false,
                message:
                    `Complaint cannot be accepted from its current status: ` +
                    `${existingComplaint.status}`
            });
        }

        await addHistory(
            complaint._id,
            "COMPLAINT_ACCEPTED",
            "Complaint accepted by police officer",
            police._id
        );

        await notifyComplaintOwner(
            complaint,
            "Complaint Accepted",
            "A police officer has accepted your complaint."
        );

        await notifyAdminsAboutComplaintStatus(
            complaint,
            "Pending",
            "Accepted",
            police
        );

        return res.status(200).json({
            success: true,
            message: "Complaint accepted successfully",
            complaint
        });
    } catch (error) {
        console.error("ACCEPT COMPLAINT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to accept complaint"
        });
    }
};

// ==========================================
// UPDATE POLICE COMPLAINT STATUS
// ==========================================

const updatePoliceComplaintStatus = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { status } = req.body || {};

        if (
            typeof status !== "string" ||
            !ALLOWED_STATUSES.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint status"
            });
        }

        const police = await isApprovedPolice(req.user?._id);

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Approved police account required"
            });
        }

        const existingComplaint = await Complaint.findById(
            req.params.id
        ).select("status assignedPolice");

        if (!existingComplaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (
            !existingComplaint.assignedPolice ||
            existingComplaint.assignedPolice.toString() !==
                police._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "This complaint is not assigned to you"
            });
        }

        const previousStatus = existingComplaint.status;

        const allowedTransitions =
            COMPLAINT_STATUS_TRANSITIONS[previousStatus] || [];

        if (!allowedTransitions.includes(status)) {
            return res.status(409).json({
                success: false,
                message:
                    `Status transition from ${previousStatus} to ${status} is not allowed`
            });
        }

        const updateFields = {
            status
        };

        if (status === "Resolved") {
            updateFields.resolvedAt = new Date();
        }

        const complaint = await Complaint.findOneAndUpdate(
            {
                _id: req.params.id,
                assignedPolice: police._id,
                status: previousStatus
            },
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-lawyerReport");

        if (!complaint) {
            return res.status(409).json({
                success: false,
                message:
                    "Complaint status changed. Please refresh and try again."
            });
        }

        await addHistory(
            complaint._id,
            "STATUS_UPDATED",
            `Complaint status changed from ${previousStatus} to ${status} by police officer.`,
            police._id
        );

        await notifyComplaintOwner(
            complaint,
            "Complaint Status Updated",
            `Your complaint status has been changed from ${previousStatus} to ${status}.`
        );

        await notifyAdminsAboutComplaintStatus(
            complaint,
            previousStatus,
            status,
            police
        );

        return res.status(200).json({
            success: true,
            message: "Complaint status updated successfully",
            complaint
        });
    } catch (error) {
        console.error(
            "UPDATE POLICE COMPLAINT STATUS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update complaint status"
        });
    }
};

// ==========================================
// GET ALL POLICE OFFICERS
// ADMIN ONLY
// ==========================================

const getAllPoliceOfficers = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        const policeUsers = await User.find(
            { role: "police" },
            "name email phone role createdAt policeApprovalStatus"
        )
            .sort({ createdAt: -1 })
            .lean();

        const policeProfiles = await PoliceProfile.find({
            user: {
                $in: policeUsers.map((police) => police._id)
            }
        }).lean();

        const profileMap = new Map(
            policeProfiles.map((profile) => [
                profile.user.toString(),
                profile
            ])
        );

        const officers = policeUsers.map((police) => {
            const policeProfile = profileMap.get(
                police._id.toString()
            );

            return {
                _id: police._id,
                name: police.name,
                email: police.email,
                phone:
                    police.phone ||
                    policeProfile?.phone ||
                    "",
                role: police.role,
                createdAt: police.createdAt,
                policeApprovalStatus:
                    police.policeApprovalStatus || "Pending",
                policeProfile: policeProfile
                    ? {
                        _id: policeProfile._id,
                        stationName: policeProfile.stationName || "",
                        badgeNumber: policeProfile.badgeNumber || "",
                        phone: policeProfile.phone || "",
                        city: policeProfile.city || "",
                        address: policeProfile.address || "",
                        assignedArea: policeProfile.assignedArea || "",
                        isAvailable: policeProfile.isAvailable
                    }
                    : null,
                hasPoliceProfile: Boolean(policeProfile)
            };
        });

        return res.status(200).json({
            success: true,
            count: officers.length,
            officers
        });
    } catch (error) {
        console.error("GET ALL POLICE OFFICERS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police officers"
        });
    }
};

// ==========================================
// GET SINGLE POLICE OFFICER
// ADMIN ONLY
// ==========================================

const getPoliceOfficerById = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid police officer ID"
            });
        }

        const police = await User.findOne(
            {
                _id: req.params.id,
                role: "police"
            },
            "name email phone role createdAt policeApprovalStatus"
        ).lean();

        if (!police) {
            return res.status(404).json({
                success: false,
                message: "Police officer not found"
            });
        }

        const policeProfile = await PoliceProfile.findOne({
            user: police._id
        }).lean();

        return res.status(200).json({
            success: true,
            officer: {
                _id: police._id,
                name: police.name,
                email: police.email,
                phone:
                    police.phone ||
                    policeProfile?.phone ||
                    "",
                role: police.role,
                createdAt: police.createdAt,
                policeApprovalStatus:
                    police.policeApprovalStatus || "Pending",
                policeProfile: policeProfile
                    ? {
                        _id: policeProfile._id,
                        stationName: policeProfile.stationName || "",
                        badgeNumber: policeProfile.badgeNumber || "",
                        phone: policeProfile.phone || "",
                        city: policeProfile.city || "",
                        address: policeProfile.address || "",
                        assignedArea: policeProfile.assignedArea || "",
                        isAvailable: policeProfile.isAvailable
                    }
                    : null,
                hasPoliceProfile: Boolean(policeProfile)
            }
        });
    } catch (error) {
        console.error("GET POLICE OFFICER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police officer"
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    createPoliceProfile,
    getMyPoliceProfile,
    updatePoliceProfile,
    getAssignedComplaints,
    acceptComplaint,
    updatePoliceComplaintStatus,
    getAllPoliceOfficers,
    getPoliceOfficerById
};
