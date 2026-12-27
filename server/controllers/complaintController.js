
const mongoose = require("mongoose");

const Complaint = require("../models/Complaint");
const ComplaintHistory = require("../models/ComplaintHistory");
const User = require("../models/User");
const createNotification = require("../utils/createNotification");

// ==========================================
// CONSTANTS
// ==========================================

const ALLOWED_STATUSES = [
    "Pending",
    "Accepted",
    "Under Investigation",
    "Resolved",
    "Rejected"
];

const ALLOWED_STATUS_TRANSITIONS = {
    Pending: ["Accepted", "Rejected"],
    Accepted: ["Under Investigation", "Rejected"],
    "Under Investigation": ["Resolved", "Rejected"],
    Resolved: [],
    Rejected: []
};

const CLOSED_STATUSES = ["Resolved", "Rejected"];

const ALLOWED_CATEGORIES = [
    "Harassment",
    "Stalking",
    "Domestic Violence",
    "Kidnapping",
    "Cyber Crime",
    "Other"
];

const ALLOWED_PRIORITIES = [
    "Low",
    "Medium",
    "High",
    "Emergency"
];

const MAX_TITLE_LENGTH = 150;
const MAX_DESCRIPTION_LENGTH = 10000;
const MAX_NOTE_LENGTH = 5000;
const MAX_ADDRESS_LENGTH = 500;
const MAX_EVIDENCE_FILES = 10;

// ==========================================
// COMMON HELPERS
// ==========================================

const isValidId = (id) => {
    return mongoose.isValidObjectId(id);
};

const getId = (value) => {
    if (!value) return null;

    return value._id
        ? value._id.toString()
        : value.toString();
};

const isAdmin = (req) => {
    return req.user?.role === "admin";
};

const isOwner = (complaint, userId) => {
    return getId(complaint.user) === getId(userId);
};

const isAssignedPolice = (complaint, userId) => {
    return getId(complaint.assignedPolice) === getId(userId);
};

const isAssignedLawyer = (complaint, userId) => {
    return getId(complaint.assignedLawyer) === getId(userId);
};

const validateText = (value, maxLength) => {
    return (
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= maxLength
    );
};

const validateCategory = (category) => {
    return ALLOWED_CATEGORIES.includes(category);
};

const validatePriority = (priority) => {
    return ALLOWED_PRIORITIES.includes(priority);
};

// ==========================================
// ROLE-BASED COMPLAINT SERIALIZATION
// ==========================================

const serializeComplaintForRole = (complaint, role) => {
    if (!complaint) return complaint;

    const serialized =
        typeof complaint.toJSON === "function"
            ? complaint.toJSON()
            : { ...complaint };

    const report = serialized.lawyerReport;

    const canViewLawyerReport =
        role === "admin" ||
        role === "lawyer" ||
        (
            role === "user" &&
            report?.approvedByLawyer === true &&
            report?.sentToUser === true
        );

    if (!canViewLawyerReport) {
        delete serialized.lawyerReport;
    }

    return serialized;
};

const serializeComplaintsForRole = (complaints, role) => {
    return complaints.map((complaint) =>
        serializeComplaintForRole(complaint, role)
    );
};

// ==========================================
// LOCATION VALIDATION
// ==========================================

const parseObject = (value, fieldName) => {
    if (value === undefined || value === null || value === "") {
        return {};
    }

    if (
        typeof value === "object" &&
        !Array.isArray(value) &&
        value !== null
    ) {
        return value;
    }

    if (typeof value !== "string") {
        throw new Error(`Invalid ${fieldName} information`);
    }

    try {
        const parsed = JSON.parse(value);

        if (
            typeof parsed !== "object" ||
            parsed === null ||
            Array.isArray(parsed)
        ) {
            throw new Error();
        }

        return parsed;
    } catch {
        throw new Error(`Invalid ${fieldName} information`);
    }
};

const validateLocation = (location) => {
    if (
        typeof location !== "object" ||
        location === null ||
        Array.isArray(location)
    ) {
        return false;
    }

    if (
        location.address !== undefined &&
        (
            typeof location.address !== "string" ||
            location.address.length > MAX_ADDRESS_LENGTH
        )
    ) {
        return false;
    }

    const hasLatitude =
        location.latitude !== undefined &&
        location.latitude !== "";

    const hasLongitude =
        location.longitude !== undefined &&
        location.longitude !== "";

    if (hasLatitude !== hasLongitude) {
        return false;
    }

    if (!hasLatitude && !hasLongitude) {
        return true;
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
};

const normalizeLocation = (location) => {
    if (
        location.latitude === undefined ||
        location.latitude === "" ||
        location.longitude === undefined ||
        location.longitude === ""
    ) {
        return {
            address: location.address || "",
            latitude: undefined,
            longitude: undefined
        };
    }

    return {
        address: location.address || "",
        latitude: Number(location.latitude),
        longitude: Number(location.longitude)
    };
};

// ==========================================
// STRICT COMPLAINT ACCESS CONTROL
// ==========================================

const canViewComplaint = (complaint, req) => {
    const userId = getId(req.user?._id);
    const role = req.user?.role;

    if (!userId || !role) {
        return false;
    }

    if (role === "admin") {
        return true;
    }

    if (role === "user") {
        return isOwner(complaint, userId);
    }

    if (role === "police") {
        return isAssignedPolice(complaint, userId);
    }

    if (role === "lawyer") {
        return isAssignedLawyer(complaint, userId);
    }

    return false;
};

// ==========================================
// VERIFY APPROVED POLICE
// ==========================================

const getApprovedPolice = async (req, res) => {
    if (req.user?.role !== "police" || !req.user?._id) {
        res.status(403).json({
            success: false,
            message: "Only approved police officers can perform this action"
        });

        return null;
    }

    const police = await User.findById(req.user._id)
        .select("role policeApprovalStatus");

    if (
        !police ||
        police.role !== "police" ||
        police.policeApprovalStatus !== "Approved"
    ) {
        res.status(403).json({
            success: false,
            message: "Your police account is not approved."
        });

        return null;
    }

    return police;
};

// ==========================================
// VERIFY APPROVED LAWYER
// ==========================================

const getApprovedLawyer = async (req, res) => {
    if (req.user?.role !== "lawyer" || !req.user?._id) {
        res.status(403).json({
            success: false,
            message: "Only approved lawyers can perform this action"
        });

        return null;
    }

    const lawyer = await User.findById(req.user._id)
        .select("role lawyerApprovalStatus name email");

    if (!lawyer || lawyer.role !== "lawyer") {
        res.status(403).json({
            success: false,
            message: "Lawyer account not found"
        });

        return null;
    }

    if (lawyer.lawyerApprovalStatus !== "Approved") {
        const status = lawyer.lawyerApprovalStatus || "Pending";

        res.status(403).json({
            success: false,
            lawyerApprovalStatus: status,
            message:
                status === "Rejected"
                    ? "Your lawyer account has been rejected."
                    : "Your lawyer account is awaiting admin approval."
        });

        return null;
    }

    return lawyer;
};

// ==========================================
// ADD COMPLAINT HISTORY
// ==========================================

const addHistory = async (
    complaintId,
    performedBy,
    action,
    description
) => {
    try {
        return await ComplaintHistory.create({
            complaint: complaintId,
            performedBy,
            action,
            description: String(description).slice(0, MAX_NOTE_LENGTH)
        });
    } catch (error) {
        console.error("ADD HISTORY ERROR:", error.message);
        return null;
    }
};

// ==========================================
// SEND NOTIFICATION SAFELY
// ==========================================

const sendNotification = async (
    userId,
    title,
    message,
    type,
    referenceId,
    referenceType = "COMPLAINT"
) => {
    if (!userId) return;

    try {
        await createNotification(
            userId,
            title,
            message,
            type,
            referenceId,
            referenceType
        );
    } catch (error) {
        console.error("NOTIFICATION ERROR:", error.message);
    }
};

// ==========================================
// POPULATE COMPLAINT
// ==========================================

const getPopulatedComplaint = (complaintId) => {
    return Complaint.findById(complaintId)
        .populate("user", "name email phone")
        .populate("createdBy", "name email phone role")
        .populate("assignedPolice", "name email phone")
        .populate("assignedLawyer", "name email phone");
};

// ==========================================
// GET MY COMPLAINTS
// ==========================================

const getMyComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({
            user: req.user._id
        })
            .populate("assignedPolice", "name email phone")
            .populate("assignedLawyer", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            complaints: serializeComplaintsForRole(
                complaints,
                req.user.role
            )
        });
    } catch (error) {
        console.error("GET MY COMPLAINTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch complaints"
        });
    }
};

// ==========================================
// CREATE USER COMPLAINT
// ==========================================

const createComplaint = async (req, res) => {
    try {
        if (req.user?.role !== "user") {
            return res.status(403).json({
                success: false,
                message: "Only users can create user complaints"
            });
        }

        const {
            title,
            description,
            category = "Other",
            priority = "Medium"
        } = req.body;

        if (!validateText(title, MAX_TITLE_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: `Title is required and must not exceed ${MAX_TITLE_LENGTH} characters`
            });
        }

        if (!validateText(description, MAX_DESCRIPTION_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: "Description is required or exceeds the allowed length"
            });
        }

        if (!validateCategory(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint category"
            });
        }

        if (!validatePriority(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint priority"
            });
        }

        let location;

        try {
            location = parseObject(req.body.location, "location");
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (!validateLocation(location)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint location"
            });
        }

        const files = Array.isArray(req.files) ? req.files : [];

        if (files.length > MAX_EVIDENCE_FILES) {
            return res.status(400).json({
                success: false,
                message: `Maximum ${MAX_EVIDENCE_FILES} evidence files are allowed`
            });
        }

        const evidence = files.map((file) => ({
            url: file.path,
            type: file.mimetype || "File"
        }));

        if (evidence.some((item) => !item.url)) {
            return res.status(400).json({
                success: false,
                message: "Invalid evidence upload"
            });
        }

        const complaint = await Complaint.create({
            user: req.user._id,
            createdBy: req.user._id,
            caseSource: "USER_CREATED",
            title: title.trim(),
            description: description.trim(),
            category,
            priority,
            evidence,
            location: normalizeLocation(location),
            status: "Pending"
        });

        await addHistory(
            complaint._id,
            req.user._id,
            "COMPLAINT_CREATED",
            "Complaint was created by the user."
        );

        return res.status(201).json({
            success: true,
            message: "Complaint created successfully",
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("CREATE COMPLAINT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create complaint"
        });
    }
};

// ==========================================
// GET SINGLE COMPLAINT
// ==========================================

const getComplaintById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await getPopulatedComplaint(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!canViewComplaint(complaint, req)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this complaint"
            });
        }

        if (req.user.role === "police") {
            const police = await getApprovedPolice(req, res);
            if (!police) return;
        }

        if (req.user.role === "lawyer") {
            const lawyer = await getApprovedLawyer(req, res);
            if (!lawyer) return;
        }

        return res.status(200).json({
            success: true,
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("GET COMPLAINT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch complaint"
        });
    }
};

// ==========================================
// GET COMPLAINT HISTORY
// ==========================================

const getComplaintHistory = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!canViewComplaint(complaint, req)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this complaint history"
            });
        }

        if (req.user.role === "police") {
            const police = await getApprovedPolice(req, res);
            if (!police) return;
        }

        if (req.user.role === "lawyer") {
            const lawyer = await getApprovedLawyer(req, res);
            if (!lawyer) return;
        }

        const history = await ComplaintHistory.find({
            complaint: complaint._id
        })
            .populate("performedBy", "name email role")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            history
        });
    } catch (error) {
        console.error("GET COMPLAINT HISTORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch complaint history"
        });
    }
};

// ==========================================
// GET ALL COMPLAINTS - ADMIN / POLICE
// ==========================================

const getAllComplaints = async (req, res) => {
    try {
        if (!["admin", "police"].includes(req.user?.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view all complaints"
            });
        }

        let filter = {};

        if (req.user.role === "police") {
            const police = await getApprovedPolice(req, res);
            if (!police) return;

            filter = {
                assignedPolice: police._id
            };
        }

        const complaints = await Complaint.find(filter)
            .populate("user", "name email phone")
            .populate("createdBy", "name email role")
            .populate("assignedPolice", "name email phone")
            .populate("assignedLawyer", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: complaints.length,
            complaints: serializeComplaintsForRole(
                complaints,
                req.user.role
            )
        });
    } catch (error) {
        console.error("GET ALL COMPLAINTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch complaints"
        });
    }
};

// ==========================================
// UPDATE COMPLAINT DETAILS - OWNER / ADMIN
// ==========================================

const updateComplaint = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!isOwner(complaint, req.user._id) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this complaint"
            });
        }

        if (
            CLOSED_STATUSES.includes(complaint.status) &&
            !isAdmin(req)
        ) {
            return res.status(409).json({
                success: false,
                message: "A closed complaint cannot be edited"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "priority",
            "location"
        ];

        const submittedFields = Object.keys(req.body);

        if (submittedFields.some((field) => !allowedFields.includes(field))) {
            return res.status(400).json({
                success: false,
                message: "One or more fields are not allowed to be updated"
            });
        }

        if (req.body.title !== undefined) {
            if (!validateText(req.body.title, MAX_TITLE_LENGTH)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid complaint title"
                });
            }

            complaint.title = req.body.title.trim();
        }

        if (req.body.description !== undefined) {
            if (!validateText(req.body.description, MAX_DESCRIPTION_LENGTH)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid complaint description"
                });
            }

            complaint.description = req.body.description.trim();
        }

        if (req.body.category !== undefined) {
            if (!validateCategory(req.body.category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid complaint category"
                });
            }

            complaint.category = req.body.category;
        }

        if (req.body.priority !== undefined) {
            if (!validatePriority(req.body.priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid complaint priority"
                });
            }

            complaint.priority = req.body.priority;
        }

        if (req.body.location !== undefined) {
            let location;

            try {
                location = parseObject(req.body.location, "location");
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            if (!validateLocation(location)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid complaint location"
                });
            }

            complaint.location = normalizeLocation(location);
        }

        await complaint.save();

        await addHistory(
            complaint._id,
            req.user._id,
            "COMPLAINT_UPDATED",
            "Complaint details were updated."
        );

        return res.status(200).json({
            success: true,
            message: "Complaint updated successfully",
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("UPDATE COMPLAINT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update complaint"
        });
    }
};

// ==========================================
// UPDATE STATUS - ADMIN / ASSIGNED POLICE
// ==========================================

const updateStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { status } = req.body;

        if (!ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint status"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        const authorized =
            isAdmin(req) ||
            (
                req.user.role === "police" &&
                isAssignedPolice(complaint, req.user._id)
            );

        if (!authorized) {
            return res.status(403).json({
                success: false,
                message: "Only an admin or assigned police officer can update complaint status"
            });
        }

        if (req.user.role === "police") {
            const police = await getApprovedPolice(req, res);
            if (!police) return;
        }

        const previousStatus = complaint.status;

        if (previousStatus === status) {
            return res.status(200).json({
                success: true,
                message: "Complaint already has this status",
                complaint: serializeComplaintForRole(
                    complaint,
                    req.user.role
                )
            });
        }

        const allowedTransitions =
            ALLOWED_STATUS_TRANSITIONS[previousStatus] || [];

        if (!allowedTransitions.includes(status)) {
            return res.status(409).json({
                success: false,
                message: `Complaint cannot transition from ${previousStatus} to ${status}`
            });
        }

        const updateFields = {
            status
        };

        if (status === "Resolved") {
            updateFields.resolvedAt = new Date();
        }

        const updatedComplaint = await Complaint.findOneAndUpdate(
            {
                _id: complaint._id,
                status: previousStatus
            },
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedComplaint) {
            return res.status(409).json({
                success: false,
                message: "Complaint status changed by another request. Please refresh and try again."
            });
        }

        await addHistory(
            updatedComplaint._id,
            req.user._id,
            "STATUS_UPDATED",
            `Complaint status changed from ${previousStatus} to ${status}.`
        );

        if (updatedComplaint.user) {
            await sendNotification(
                updatedComplaint.user,
                "Complaint Status Updated",
                `Your complaint status has been changed from ${previousStatus} to ${status}.`,
                "COMPLAINT_STATUS",
                updatedComplaint._id,
                "COMPLAINT"
            );
        }

        try {
            const admins = await User.find({
                role: "admin"
            }).select("_id");

            const notificationType =
                status === "Resolved"
                    ? "CASE_RESOLVED"
                    : "COMPLAINT_STATUS";

            const notificationTitle =
                status === "Resolved"
                    ? "Complaint Resolved"
                    : "Complaint Status Updated";

            const notificationMessage =
                `Complaint ${updatedComplaint._id} status changed from ${previousStatus} to ${status}.`;

            const results = await Promise.allSettled(
                admins.map((admin) =>
                    createNotification(
                        admin._id,
                        notificationTitle,
                        notificationMessage,
                        notificationType,
                        updatedComplaint._id,
                        "COMPLAINT"
                    )
                )
            );

            results.forEach((result, index) => {
                if (result.status === "rejected") {
                    console.error(
                        `Admin notification failed for ${admins[index]._id}:`,
                        result.reason
                    );
                }
            });
        } catch (notificationError) {
            console.error(
                "ADMIN STATUS NOTIFICATION ERROR:",
                notificationError
            );
        }

        return res.status(200).json({
            success: true,
            message: "Complaint status updated successfully",
            complaint: serializeComplaintForRole(
                updatedComplaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("UPDATE STATUS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update complaint status"
        });
    }
};

// ==========================================
// ASSIGN POLICE - ADMIN ONLY
// ==========================================

const assignPolice = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Only an admin can assign police officers"
            });
        }

        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { policeId } = req.body;

        if (!isValidId(policeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid police ID"
            });
        }

        const [complaint, police] = await Promise.all([
            Complaint.findById(req.params.id),
            User.findById(policeId)
        ]);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!police || police.role !== "police") {
            return res.status(404).json({
                success: false,
                message: "Police user not found"
            });
        }

        if (police.policeApprovalStatus !== "Approved") {
            return res.status(403).json({
                success: false,
                message: "Only admin-approved police officers can be assigned."
            });
        }

        if (CLOSED_STATUSES.includes(complaint.status)) {
            return res.status(409).json({
                success: false,
                message: "Police cannot be assigned to a closed complaint"
            });
        }

        if (getId(complaint.assignedPolice) === getId(police._id)) {
            return res.status(200).json({
                success: true,
                message: "This police officer is already assigned",
                complaint: serializeComplaintForRole(
                    await getPopulatedComplaint(complaint._id),
                    req.user.role
                )
            });
        }

        const previousPoliceId = complaint.assignedPolice || null;

        const updatedComplaint = await Complaint.findOneAndUpdate(
            {
                _id: complaint._id,
                status: complaint.status,
                assignedPolice: previousPoliceId
            },
            {
                $set: {
                    assignedPolice: police._id,
                    assignedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedComplaint) {
            return res.status(409).json({
                success: false,
                message: "Complaint assignment changed by another request. Please refresh and try again."
            });
        }

        await addHistory(
            updatedComplaint._id,
            req.user._id,
            "POLICE_ASSIGNED",
            `Complaint assigned to police officer ${police.name || police.email}.`
        );

        await sendNotification(
            police._id,
            "New Complaint Assigned",
            "A complaint has been assigned to you.",
            "POLICE_ASSIGNED",
            updatedComplaint._id
        );

        await sendNotification(
            updatedComplaint.user,
            "Police Assigned",
            "A police officer has been assigned to your complaint.",
            "POLICE_ASSIGNED",
            updatedComplaint._id
        );

        const populatedComplaint = await getPopulatedComplaint(
            updatedComplaint._id
        );

        return res.status(200).json({
            success: true,
            message: "Police assigned successfully",
            complaint: serializeComplaintForRole(
                populatedComplaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("ASSIGN POLICE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to assign police"
        });
    }
};

// ==========================================
// ASSIGN LAWYER - ADMIN ONLY
// ==========================================

const assignLawyer = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Only an admin can assign lawyers"
            });
        }

        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { lawyerId } = req.body;

        if (!isValidId(lawyerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lawyer ID"
            });
        }

        const [complaint, lawyer] = await Promise.all([
            Complaint.findById(req.params.id),
            User.findById(lawyerId)
        ]);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!lawyer || lawyer.role !== "lawyer") {
            return res.status(404).json({
                success: false,
                message: "Lawyer not found"
            });
        }

        if (lawyer.lawyerApprovalStatus !== "Approved") {
            return res.status(403).json({
                success: false,
                message: "Only admin-approved lawyers can be assigned to cases."
            });
        }

        if (CLOSED_STATUSES.includes(complaint.status)) {
            return res.status(409).json({
                success: false,
                message: "Lawyer cannot be assigned to a closed complaint"
            });
        }

        if (getId(complaint.assignedLawyer) === getId(lawyer._id)) {
            return res.status(200).json({
                success: true,
                message: "This lawyer is already assigned",
                complaint: serializeComplaintForRole(
                    await getPopulatedComplaint(complaint._id),
                    req.user.role
                )
            });
        }

        const previousLawyerId = complaint.assignedLawyer || null;

        const updateFields = {
            assignedLawyer: lawyer._id,
            lawyerAssignedAt: new Date()
        };

        if (complaint.caseSource !== "LAWYER_CREATED") {
            updateFields.caseSource = "ADMIN_ASSIGNED";
        }

        const updatedComplaint = await Complaint.findOneAndUpdate(
            {
                _id: complaint._id,
                status: complaint.status,
                assignedLawyer: previousLawyerId
            },
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedComplaint) {
            return res.status(409).json({
                success: false,
                message: "Complaint assignment changed by another request. Please refresh and try again."
            });
        }

        await addHistory(
            updatedComplaint._id,
            req.user._id,
            "LAWYER_ASSIGNED",
            `Complaint assigned to lawyer ${lawyer.name || lawyer.email}.`
        );

        await sendNotification(
            lawyer._id,
            "New Legal Case Assigned",
            "A legal case has been assigned to you.",
            "COMPLAINT_ASSIGNED",
            updatedComplaint._id
        );

        await sendNotification(
            updatedComplaint.user,
            "Lawyer Assigned",
            "A lawyer has been assigned to your case.",
            "COMPLAINT_ASSIGNED",
            updatedComplaint._id
        );

        const populatedComplaint = await getPopulatedComplaint(
            updatedComplaint._id
        );

        return res.status(200).json({
            success: true,
            message: "Lawyer assigned successfully",
            complaint: serializeComplaintForRole(
                populatedComplaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("ASSIGN LAWYER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to assign lawyer"
        });
    }
};

// ==========================================
// CREATE LAWYER CASE
// ==========================================

const createLawyerCase = async (req, res) => {
    try {
        const lawyer = await getApprovedLawyer(req, res);
        if (!lawyer) return;

        const {
            title,
            description,
            category = "Other",
            priority = "Medium"
        } = req.body;

        if (!validateText(title, MAX_TITLE_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: "Case title is required or exceeds the allowed length"
            });
        }

        if (!validateText(description, MAX_DESCRIPTION_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: "Case description is required or exceeds the allowed length"
            });
        }

        if (!validateCategory(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case category"
            });
        }

        if (!validatePriority(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case priority"
            });
        }

        let complainant;
        let location;

        try {
            complainant = parseObject(
                req.body.complainant,
                "complainant"
            );

            location = parseObject(
                req.body.location,
                "location"
            );
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        const complainantFields = [
            ["name", 150],
            ["email", 254],
            ["phone", 20]
        ];

        for (const [field, maxLength] of complainantFields) {
            if (
                complainant[field] !== undefined &&
                (
                    typeof complainant[field] !== "string" ||
                    complainant[field].length > maxLength
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid complainant ${field}`
                });
            }
        }

        if (!validateLocation(location)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case location"
            });
        }

        const files = Array.isArray(req.files) ? req.files : [];

        if (files.length > MAX_EVIDENCE_FILES) {
            return res.status(400).json({
                success: false,
                message: `Maximum ${MAX_EVIDENCE_FILES} evidence files are allowed`
            });
        }

        const evidence = files.map((file) => ({
            url: file.path,
            type: file.mimetype || "File"
        }));

        if (evidence.some((item) => !item.url)) {
            return res.status(400).json({
                success: false,
                message: "Invalid evidence upload"
            });
        }

        const complaint = await Complaint.create({
            user: null,
            createdBy: lawyer._id,
            caseSource: "LAWYER_CREATED",

            complainant: {
                name: (complainant.name || "").trim(),
                email: (complainant.email || "").trim().toLowerCase(),
                phone: (complainant.phone || "").trim()
            },

            title: title.trim(),
            description: description.trim(),
            category,
            priority,
            status: "Pending",
            evidence,

            location: normalizeLocation(location),

            assignedLawyer: lawyer._id,
            lawyerAssignedAt: new Date(),
            lawyerNotes: [],

            lawyerReport: {
                summary: "",
                legalIssues: "",
                nextSteps: "",
                additionalNotes: "",
                aiAssisted: false,
                approvedByLawyer: false,
                sentToUser: false,
                sentAt: null,
                updatedAt: null
            }
        });

        await addHistory(
            complaint._id,
            lawyer._id,
            "LAWYER_CASE_CREATED",
            "Legal case was manually created by the assigned lawyer."
        );

        return res.status(201).json({
            success: true,
            message: "Legal case created successfully",
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("CREATE LAWYER CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create legal case"
        });
    }
};

// ==========================================
// GET LAWYER CASES
// ==========================================

const getLawyerComplaints = async (req, res) => {
    try {
        const lawyer = await getApprovedLawyer(req, res);
        if (!lawyer) return;

        const complaints = await Complaint.find({
            assignedLawyer: lawyer._id
        })
            .populate("user", "name email phone")
            .populate("createdBy", "name email phone role")
            .populate("assignedPolice", "name email phone")
            .populate("assignedLawyer", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            complaints: serializeComplaintsForRole(
                complaints,
                req.user.role
            )
        });
    } catch (error) {
        console.error("GET LAWYER COMPLAINTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch lawyer cases"
        });
    }
};

// ==========================================
// GET SINGLE LAWYER CASE
// ==========================================

const getLawyerComplaintById = async (req, res) => {
    try {
        const lawyer = await getApprovedLawyer(req, res);
        if (!lawyer) return;

        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await Complaint.findOne({
            _id: req.params.id,
            assignedLawyer: lawyer._id
        })
            .populate("user", "name email phone")
            .populate("createdBy", "name email phone role")
            .populate("assignedPolice", "name email phone")
            .populate("assignedLawyer", "name email phone");

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Assigned case not found"
            });
        }

        const history = await ComplaintHistory.find({
            complaint: complaint._id
        })
            .populate("performedBy", "name email role")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            ),
            history
        });
    } catch (error) {
        console.error("GET LAWYER CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch lawyer case"
        });
    }
};

// ==========================================
// ADD LAWYER NOTE
// ==========================================

const addLawyerNote = async (req, res) => {
    try {
        const lawyer = await getApprovedLawyer(req, res);
        if (!lawyer) return;

        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { note } = req.body;

        if (!validateText(note, MAX_NOTE_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: "Note is required or exceeds the allowed length"
            });
        }

        const complaint = await Complaint.findOne({
            _id: req.params.id,
            assignedLawyer: lawyer._id
        });

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Assigned case not found"
            });
        }

        complaint.lawyerNotes.push({
            note: note.trim(),
            addedBy: lawyer._id,
            date: new Date()
        });

        await complaint.save();

        await addHistory(
            complaint._id,
            lawyer._id,
            "LAWYER_NOTE_ADDED",
            note.trim()
        );

        return res.status(200).json({
            success: true,
            message: "Lawyer note added successfully",
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("ADD LAWYER NOTE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add lawyer note"
        });
    }
};

// ==========================================
// ADD POLICE INVESTIGATION NOTE
// ==========================================

const addInvestigationNote = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const { note } = req.body;

        if (!validateText(note, MAX_NOTE_LENGTH)) {
            return res.status(400).json({
                success: false,
                message: "Investigation note is required or exceeds the allowed length"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        const authorized =
            isAdmin(req) ||
            (
                req.user.role === "police" &&
                isAssignedPolice(complaint, req.user._id)
            );

        if (!authorized) {
            return res.status(403).json({
                success: false,
                message: "Only the assigned police officer or admin can add investigation notes"
            });
        }

        if (req.user.role === "police") {
            const police = await getApprovedPolice(req, res);
            if (!police) return;
        }

        if (!Array.isArray(complaint.investigationNotes)) {
            complaint.investigationNotes = [];
        }

        complaint.investigationNotes.push({
            note: note.trim(),
            addedBy: req.user._id,
            date: new Date()
        });

        await complaint.save();

        await addHistory(
            complaint._id,
            req.user._id,
            "INVESTIGATION_NOTE_ADDED",
            note.trim()
        );

        return res.status(200).json({
            success: true,
            message: "Investigation note added successfully",
            complaint: serializeComplaintForRole(
                complaint,
                req.user.role
            )
        });
    } catch (error) {
        console.error("ADD INVESTIGATION NOTE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add investigation note"
        });
    }
};

// ==========================================
// DELETE COMPLAINT - OWNER / ADMIN
// ==========================================

const deleteComplaint = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!isOwner(complaint, req.user._id) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this complaint"
            });
        }

        if (
            complaint.assignedPolice ||
            complaint.assignedLawyer ||
            complaint.status !== "Pending"
        ) {
            return res.status(409).json({
                success: false,
                message: "This complaint is part of an active or completed case workflow and cannot be deleted"
            });
        }

        const deletedComplaint = await Complaint.findOneAndDelete({
            _id: complaint._id,
            status: "Pending",
            assignedPolice: null,
            assignedLawyer: null
        });

        if (!deletedComplaint) {
            return res.status(409).json({
                success: false,
                message: "Complaint changed during deletion. Please refresh and try again."
            });
        }

        try {
            await ComplaintHistory.deleteMany({
                complaint: deletedComplaint._id
            });
        } catch (historyError) {
            console.error(
                "COMPLAINT HISTORY CLEANUP ERROR:",
                historyError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Complaint deleted successfully"
        });
    } catch (error) {
        console.error("DELETE COMPLAINT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete complaint"
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    createComplaint,
    getMyComplaints,
    getComplaintById,
    getComplaintHistory,
    getAllComplaints,
    updateComplaint,
    updateStatus,
    assignPolice,
    assignLawyer,
    createLawyerCase,
    getLawyerComplaints,
    getLawyerComplaintById,
    addLawyerNote,
    addInvestigationNote,
    deleteComplaint
};
