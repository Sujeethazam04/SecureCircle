
const mongoose = require("mongoose");
const Complaint = require("../models/Complaint");
const ComplaintHistory = require("../models/ComplaintHistory");
const User = require("../models/User");
const PDFDocument = require("pdfkit");

const createNotification = require("../utils/createNotification");

// ==========================================
// CONSTANTS
// ==========================================

const MAX_NOTE_LENGTH = 5000;
const MAX_REPORT_FIELD_LENGTH = 10000;

const CLOSED_CASE_STATUSES = ["Resolved", "Rejected"];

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

const ALLOWED_STATUSES = [
    "Pending",
    "Accepted",
    "Under Investigation",
    "Resolved",
    "Rejected"
];

const VALID_STATUS_TRANSITIONS = {
    Pending: ["Accepted", "Rejected"],
    Accepted: ["Under Investigation", "Rejected"],
    "Under Investigation": ["Resolved"],
    Resolved: [],
    Rejected: []
};

const TRANSACTION_OPTIONS = {
    readPreference: "primary",
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" }
};

// ==========================================
// VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id) &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

// ==========================================
// VALIDATE REQUEST BODY
// ==========================================

const isPlainObject = (value) => {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        (
            Object.getPrototypeOf(value) === Object.prototype ||
            Object.getPrototypeOf(value) === null
        )
    );
};

// ==========================================
// RUN DATABASE TRANSACTION
// ==========================================

const runCaseTransaction = async (callback) => {
    const session = await mongoose.startSession();

    try {
        let result;

        await session.withTransaction(async () => {
            result = await callback(session);
        }, TRANSACTION_OPTIONS);

        return result;
    } finally {
        await session.endSession();
    }
};

// ==========================================
// VERIFY APPROVED LAWYER
// ==========================================

const verifyApprovedLawyer = async (req, res) => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });

        return false;
    }

    if (req.user.role !== "lawyer") {
        res.status(403).json({
            success: false,
            message: "Only lawyers can access this resource"
        });

        return false;
    }

    const lawyer = await User.findOne({
        _id: req.user._id,
        role: "lawyer",
        lawyerApprovalStatus: "Approved"
    }).select("_id name email");

    if (!lawyer) {
        res.status(403).json({
            success: false,
            message: "Your lawyer account is not approved"
        });

        return false;
    }

    return true;
};

// ==========================================
// GET LAWYER DISPLAY NAME
// ==========================================

const getLawyerName = (req, lawyerId) => {
    return (
        req.user?.name ||
        req.user?.email ||
        lawyerId?.toString() ||
        "Assigned Lawyer"
    );
};

// ==========================================
// VALIDATE TEXT
// ==========================================

const validateText = (
    value,
    maxLength,
    required = false
) => {
    if (typeof value !== "string") {
        return null;
    }

    const sanitized = value.trim();

    if (required && !sanitized) {
        return null;
    }

    if (sanitized.length > maxLength) {
        return null;
    }

    return sanitized;
};

// ==========================================
// VALIDATE LOCATION
// ==========================================

const validateLocation = (location) => {
    if (location === undefined || location === null) {
        return {
            valid: true,
            value: undefined
        };
    }

    if (!isPlainObject(location)) {
        return { valid: false };
    }

    const allowedFields = [
        "latitude",
        "longitude",
        "address"
    ];

    if (
        Object.keys(location).some(
            (field) => !allowedFields.includes(field)
        )
    ) {
        return { valid: false };
    }

    const {
        latitude,
        longitude,
        address
    } = location;

    const hasLatitude =
        latitude !== undefined &&
        latitude !== null &&
        latitude !== "";

    const hasLongitude =
        longitude !== undefined &&
        longitude !== null &&
        longitude !== "";

    if (hasLatitude !== hasLongitude) {
        return { valid: false };
    }

    const result = {};

    if (hasLatitude && hasLongitude) {
        const lat = Number(latitude);
        const lng = Number(longitude);

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            lat < -90 ||
            lat > 90 ||
            lng < -180 ||
            lng > 180
        ) {
            return { valid: false };
        }

        result.latitude = lat;
        result.longitude = lng;
    }

    if (address !== undefined) {
        const sanitizedAddress = validateText(
            address,
            500
        );

        if (sanitizedAddress === null) {
            return { valid: false };
        }

        result.address = sanitizedAddress;
    }

    return {
        valid: true,
        value: result
    };
};

// ==========================================
// VALIDATE COMPLAINANT
// ==========================================

const validateComplainant = (complainant) => {
    if (
        complainant === undefined ||
        complainant === null
    ) {
        return {
            valid: true,
            value: {}
        };
    }

    if (!isPlainObject(complainant)) {
        return { valid: false };
    }

    const allowedFields = [
        "name",
        "email",
        "phone"
    ];

    if (
        Object.keys(complainant).some(
            (field) => !allowedFields.includes(field)
        )
    ) {
        return { valid: false };
    }

    const result = {};

    const limits = {
        name: 100,
        email: 254,
        phone: 20
    };

    for (const field of allowedFields) {
        if (complainant[field] === undefined) {
            continue;
        }

        const value = validateText(
            complainant[field],
            limits[field]
        );

        if (value === null) {
            return { valid: false };
        }

        result[field] = value;
    }

    if (result.email) {
        result.email = result.email.toLowerCase();

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)
        ) {
            return { valid: false };
        }
    }

    return {
        valid: true,
        value: result
    };
};

// ==========================================
// CREATE CASE HISTORY
// History is saved in the same transaction
// as the corresponding case update.
// ==========================================

const createCaseHistory = async ({
    complaintId,
    lawyerId,
    action,
    description,
    session
}) => {
    const history = new ComplaintHistory({
        complaint: complaintId,
        performedBy: lawyerId,
        action,
        description
    });

    await history.save({ session });

    return history;
};

// ==========================================
// CREATE USER NOTIFICATION
// ==========================================

const createUserNotification = async ({
    complaint,
    title,
    message
}) => {
    try {
        if (!complaint?.user) {
            return;
        }

        await createNotification(
            complaint.user,
            title,
            message,
            "GENERAL",
            complaint._id,
            "COMPLAINT"
        );
    } catch (error) {
        console.error("USER NOTIFICATION ERROR:", error);
    }
};

// ==========================================
// CREATE ADMIN NOTIFICATIONS
// ==========================================

const createAdminNotification = async ({
    complaint,
    title,
    message
}) => {
    try {
        const admins = await User.find({
            role: "admin"
        }).select("_id");

        const results = await Promise.allSettled(
            admins.map((admin) =>
                createNotification(
                    admin._id,
                    title,
                    message,
                    "GENERAL",
                    complaint?._id || null,
                    complaint ? "COMPLAINT" : "GENERAL"
                )
            )
        );

        results.forEach((result) => {
            if (result.status === "rejected") {
                console.error(
                    "ADMIN NOTIFICATION ERROR:",
                    result.reason
                );
            }
        });
    } catch (error) {
        console.error(
            "CREATE ADMIN NOTIFICATION ERROR:",
            error
        );
    }
};

// ==========================================
// CHECK CLOSED CASE STATUS
// ==========================================

const getClosedCaseStatus = async (id, lawyerId) => {
    const complaint = await Complaint.findOne({
        _id: id,
        assignedLawyer: lawyerId
    }).select("status");

    if (!complaint) {
        return null;
    }

    return CLOSED_CASE_STATUSES.includes(complaint.status)
        ? complaint.status
        : null;
};

// ==========================================
// CREATE MANUAL LAWYER CASE
// POST /api/lawyer-cases/create
// ==========================================

const createLawyerCase = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        if (!isPlainObject(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "priority",
            "location",
            "complainant"
        ];

        if (
            Object.keys(req.body).some(
                (field) => !allowedFields.includes(field)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Request contains unsupported fields"
            });
        }

        const title = validateText(
            req.body.title,
            150,
            true
        );

        const description = validateText(
            req.body.description,
            10000,
            true
        );

        if (
            title === null ||
            title.length < 3 ||
            description === null
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid case title and description are required"
            });
        }

        const category = req.body.category === undefined
            ? "Other"
            : req.body.category;

        const priority = req.body.priority === undefined
            ? "Medium"
            : req.body.priority;

        if (!ALLOWED_CATEGORIES.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint category"
            });
        }

        if (!ALLOWED_PRIORITIES.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint priority"
            });
        }

        const locationResult = validateLocation(
            req.body.location
        );

        if (!locationResult.valid) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident location"
            });
        }

        const complainantResult = validateComplainant(
            req.body.complainant
        );

        if (!complainantResult.valid) {
            return res.status(400).json({
                success: false,
                message: "Invalid complainant information"
            });
        }

        const lawyerId = req.user._id;

        const complaint = await runCaseTransaction(
            async (session) => {
                const [createdComplaint] = await Complaint.create(
                    [{
                        user: null,
                        createdBy: lawyerId,
                        caseSource: "LAWYER_CREATED",
                        complainant: complainantResult.value,
                        title,
                        description,
                        category,
                        priority,
                        location: locationResult.value,
                        assignedLawyer: lawyerId,
                        lawyerAssignedAt: new Date(),
                        status: "Pending"
                    }],
                    { session }
                );

                await createCaseHistory({
                    complaintId: createdComplaint._id,
                    lawyerId,
                    action: "LAWYER_CASE_CREATED",
                    description:
                        "Legal case was manually created by the assigned lawyer.",
                    session
                });

                return createdComplaint;
            }
        );

        await createAdminNotification({
            complaint,
            title: "New Legal Case Created",
            message: `A new legal case "${complaint.title}" has been created by lawyer ${getLawyerName(req, lawyerId)}.`
        });

        return res.status(201).json({
            success: true,
            message: "Legal case created successfully",
            complaint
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
// GET ALL LAWYER CASES
// GET /api/lawyer-cases
// ==========================================

const getLawyerCases = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const cases = await Complaint.find({
            assignedLawyer: req.user._id
        })
            .populate("user", "name email phone")
            .populate("createdBy", "name email")
            .populate("assignedPolice", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: cases.length,
            cases
        });
    } catch (error) {
        console.error("GET LAWYER CASES ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch lawyer cases"
        });
    }
};

// ==========================================
// GET SINGLE LAWYER CASE
// GET /api/lawyer-cases/:id
// ==========================================

const getLawyerCaseById = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const complaint = await Complaint.findOne({
            _id: id,
            assignedLawyer: req.user._id
        })
            .populate("user", "name email phone")
            .populate("createdBy", "name email")
            .populate("assignedPolice", "name email")
            .populate("assignedLawyer", "name email");

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Case not found or not assigned to you"
            });
        }

        return res.status(200).json({
            success: true,
            complaint
        });
    } catch (error) {
        console.error("GET LAWYER CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch case"
        });
    }
};

// ==========================================
// ACCEPT LAWYER CASE
// PUT /api/lawyer-cases/:id/accept
// ==========================================

const acceptLawyerCase = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        status: "Pending"
                    },
                    {
                        $set: {
                            status: "Accepted"
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return { complaint: null };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_CASE_ACCEPTED",
                    description: "Lawyer accepted the legal case.",
                    session
                });

                return { complaint };
            }
        );

        const { complaint } = result;

        if (!complaint) {
            const existing = await Complaint.findOne({
                _id: id,
                assignedLawyer: lawyerId
            }).select("status");

            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: "Case not found or not assigned to you"
                });
            }

            return res.status(409).json({
                success: false,
                message: `Case cannot be accepted from its current status: ${existing.status}`
            });
        }

        await createUserNotification({
            complaint,
            title: "Lawyer Accepted Your Case",
            message:
                "Your assigned lawyer has accepted your case and started working on it."
        });

        await createAdminNotification({
            complaint,
            title: "Lawyer Accepted Case",
            message: `Lawyer ${getLawyerName(req, lawyerId)} has accepted case ${complaint._id}.`
        });

        return res.status(200).json({
            success: true,
            message: "Legal case accepted successfully",
            complaint
        });
    } catch (error) {
        console.error("ACCEPT LAWYER CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to accept legal case"
        });
    }
};

// ==========================================
// UPDATE LAWYER CASE STATUS
// PUT /api/lawyer-cases/:id/status
// ==========================================

const updateLawyerCaseStatus = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        if (
            !isPlainObject(req.body) ||
            Object.keys(req.body).some(
                (field) => field !== "status"
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const { status } = req.body;

        if (!ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case status"
            });
        }

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const currentComplaint = await Complaint.findOne({
                    _id: id,
                    assignedLawyer: lawyerId
                })
                    .select("status")
                    .session(session);

                if (!currentComplaint) {
                    return {
                        kind: "not_found"
                    };
                }

                const currentStatus = currentComplaint.status;
                const allowedTransitions =
                    VALID_STATUS_TRANSITIONS[currentStatus] || [];

                if (!allowedTransitions.includes(status)) {
                    return {
                        kind: "invalid_transition",
                        currentStatus
                    };
                }

                const updateFields = { status };

                if (status === "Resolved") {
                    updateFields.resolvedAt = new Date();
                }

                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        status: currentStatus
                    },
                    {
                        $set: updateFields
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return {
                        kind: "conflict"
                    };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_STATUS_UPDATED",
                    description: `Case status changed from ${currentStatus} to ${status}`,
                    session
                });

                return {
                    kind: "success",
                    complaint,
                    currentStatus
                };
            }
        );

        if (result.kind === "not_found") {
            return res.status(404).json({
                success: false,
                message: "Lawyer case not found"
            });
        }

        if (result.kind === "invalid_transition") {
            return res.status(400).json({
                success: false,
                message: `Cannot change status from ${result.currentStatus} to ${status}`
            });
        }

        if (result.kind === "conflict") {
            return res.status(409).json({
                success: false,
                message: "Case status changed by another request. Refresh and try again."
            });
        }

        const { complaint, currentStatus } = result;

        await createUserNotification({
            complaint,
            title: "Lawyer Updated Your Case",
            message: `Your lawyer updated your case status from ${currentStatus} to ${status}.`
        });

        await createAdminNotification({
            complaint,
            title:
                status === "Resolved"
                    ? "Lawyer Case Resolved"
                    : "Lawyer Updated Case Status",
            message: `Lawyer ${getLawyerName(req, lawyerId)} changed case status from ${currentStatus} to ${status}. Case ID: ${complaint._id}`
        });

        return res.status(200).json({
            success: true,
            message: "Case status updated successfully",
            status: complaint.status,
            case: complaint
        });
    } catch (error) {
        console.error("UPDATE LAWYER CASE STATUS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update case status"
        });
    }
};

// ==========================================
// ADD LAWYER NOTE
// PUT /api/lawyer-cases/:id/notes
// Closed cases cannot be modified.
// ==========================================

const addLawyerNote = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        if (
            !isPlainObject(req.body) ||
            Object.keys(req.body).some(
                (field) => field !== "note"
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const note = validateText(
            req.body.note,
            MAX_NOTE_LENGTH,
            true
        );

        if (!note) {
            return res.status(400).json({
                success: false,
                message: "Note must contain 1 to 5000 characters"
            });
        }

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        status: { $nin: CLOSED_CASE_STATUSES }
                    },
                    {
                        $push: {
                            lawyerNotes: {
                                $each: [{
                                    note,
                                    addedBy: lawyerId,
                                    date: new Date()
                                }],
                                $slice: -500
                            }
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return { complaint: null };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_NOTE_ADDED",
                    description: "Lawyer added a new legal note to the case.",
                    session
                });

                return { complaint };
            }
        );

        const { complaint } = result;

        if (!complaint) {
            const closedStatus = await getClosedCaseStatus(
                id,
                lawyerId
            );

            if (closedStatus) {
                return res.status(409).json({
                    success: false,
                    message: `Notes cannot be added to a ${closedStatus} case`
                });
            }

            return res.status(404).json({
                success: false,
                message: "Case not found or not assigned to you"
            });
        }

        await createUserNotification({
            complaint,
            title: "Lawyer Added a Case Update",
            message: "Your lawyer has added a new update to your case."
        });

        await createAdminNotification({
            complaint,
            title: "Lawyer Added Case Update",
            message: `Lawyer ${getLawyerName(req, lawyerId)} added a new note to case ${complaint._id}.`
        });

        return res.status(200).json({
            success: true,
            message: "Lawyer note added successfully",
            notes: complaint.lawyerNotes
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
// UPDATE LAWYER REPORT
// PUT /api/lawyer-cases/:id/report
// Closed or already-sent reports cannot be edited.
// ==========================================

const updateLawyerReport = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        if (!isPlainObject(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const allowedFields = [
            "summary",
            "legalIssues",
            "nextSteps",
            "additionalNotes",
            "aiAssisted"
        ];

        const fields = Object.keys(req.body);

        if (
            fields.length === 0 ||
            fields.some(
                (field) => !allowedFields.includes(field)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid report fields"
            });
        }

        const updateFields = {};

        for (const field of [
            "summary",
            "legalIssues",
            "nextSteps",
            "additionalNotes"
        ]) {
            if (req.body[field] === undefined) {
                continue;
            }

            const value = validateText(
                req.body[field],
                MAX_REPORT_FIELD_LENGTH
            );

            if (value === null) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field} value`
                });
            }

            updateFields[`lawyerReport.${field}`] = value;
        }

        if (req.body.aiAssisted !== undefined) {
            if (typeof req.body.aiAssisted !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "aiAssisted must be a boolean"
                });
            }

            updateFields["lawyerReport.aiAssisted"] =
                req.body.aiAssisted;
        }

        // Every report edit invalidates earlier approval and delivery.
        updateFields["lawyerReport.approvedByLawyer"] = false;
        updateFields["lawyerReport.sentToUser"] = false;
        updateFields["lawyerReport.sentAt"] = null;
        updateFields["lawyerReport.updatedAt"] = new Date();

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        status: { $nin: CLOSED_CASE_STATUSES },
                        "lawyerReport.sentToUser": { $ne: true }
                    },
                    {
                        $set: updateFields
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return { complaint: null };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_REPORT_UPDATED",
                    description: "Lawyer updated the legal case report.",
                    session
                });

                return { complaint };
            }
        );

        const { complaint } = result;

        if (!complaint) {
            const existing = await Complaint.findOne({
                _id: id,
                assignedLawyer: lawyerId
            }).select("status lawyerReport.sentToUser");

            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: "Case not found or not assigned to you"
                });
            }

            if (CLOSED_CASE_STATUSES.includes(existing.status)) {
                return res.status(409).json({
                    success: false,
                    message: `Reports cannot be edited for a ${existing.status} case`
                });
            }

            if (existing.lawyerReport?.sentToUser) {
                return res.status(409).json({
                    success: false,
                    message: "A report already sent to the user cannot be edited"
                });
            }

            return res.status(409).json({
                success: false,
                message: "Report could not be updated. Refresh and try again."
            });
        }

        await createUserNotification({
            complaint,
            title: "Lawyer Updated Your Legal Report",
            message: "Your lawyer has updated the legal report for your case."
        });

        await createAdminNotification({
            complaint,
            title: "Legal Report Updated",
            message: `Lawyer ${getLawyerName(req, lawyerId)} updated the legal report for case ${complaint._id}.`
        });

        return res.status(200).json({
            success: true,
            message: "Legal report updated successfully",
            lawyerReport: complaint.lawyerReport
        });
    } catch (error) {
        console.error("UPDATE LAWYER REPORT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update legal report"
        });
    }
};

// ==========================================
// GET CASE HISTORY
// GET /api/lawyer-cases/:id/history
// ==========================================

const getLawyerCaseHistory = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const complaint = await Complaint.findOne({
            _id: id,
            assignedLawyer: req.user._id
        }).select("_id");

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Case not found or not assigned to you"
            });
        }

        const history = await ComplaintHistory.find({
            complaint: complaint._id
        })
            .populate("performedBy", "name email role")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            count: history.length,
            history
        });
    } catch (error) {
        console.error("GET LAWYER CASE HISTORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch case history"
        });
    }
};

// ==========================================
// APPROVE LAWYER REPORT
// PUT /api/lawyer-cases/:id/report/approve
// Approval and history are atomic.
// ==========================================

const approveLawyerReport = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        "lawyerReport.summary": { $regex: /\S/ },
                        "lawyerReport.legalIssues": { $regex: /\S/ },
                        "lawyerReport.nextSteps": { $regex: /\S/ },
                        "lawyerReport.approvedByLawyer": { $ne: true }
                    },
                    {
                        $set: {
                            "lawyerReport.approvedByLawyer": true,
                            "lawyerReport.updatedAt": new Date()
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return { complaint: null };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_REPORT_APPROVED",
                    description: "Lawyer approved the legal report.",
                    session
                });

                return { complaint };
            }
        );

        const { complaint } = result;

        if (!complaint) {
            const existing = await Complaint.findOne({
                _id: id,
                assignedLawyer: lawyerId
            }).select("lawyerReport");

            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: "Case not found"
                });
            }

            if (existing.lawyerReport?.approvedByLawyer) {
                return res.status(409).json({
                    success: false,
                    message: "Legal report has already been approved"
                });
            }

            return res.status(400).json({
                success: false,
                message: "Complete the legal report before approval"
            });
        }

        await createUserNotification({
            complaint,
            title: "Legal Report Approved",
            message: "Your lawyer has approved the legal report for your case."
        });

        await createAdminNotification({
            complaint,
            title: "Legal Report Approved",
            message: `Lawyer ${getLawyerName(req, lawyerId)} approved the legal report for case ${complaint._id}.`
        });

        return res.status(200).json({
            success: true,
            message: "Legal report approved successfully",
            report: complaint.lawyerReport
        });
    } catch (error) {
        console.error("APPROVE LAWYER REPORT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to approve legal report"
        });
    }
};

// ==========================================
// SEND LAWYER REPORT TO USER
// PUT /api/lawyer-cases/:id/report/send
// Delivery and history are atomic.
// ==========================================

const sendLawyerReportToUser = async (req, res) => {
    try {
        const isAuthorized = await verifyApprovedLawyer(
            req,
            res
        );

        if (!isAuthorized) return;

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const lawyerId = req.user._id;

        const result = await runCaseTransaction(
            async (session) => {
                const complaint = await Complaint.findOneAndUpdate(
                    {
                        _id: id,
                        assignedLawyer: lawyerId,
                        user: { $ne: null },
                        "lawyerReport.approvedByLawyer": true,
                        "lawyerReport.sentToUser": { $ne: true }
                    },
                    {
                        $set: {
                            "lawyerReport.sentToUser": true,
                            "lawyerReport.sentAt": new Date()
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!complaint) {
                    return { complaint: null };
                }

                await createCaseHistory({
                    complaintId: complaint._id,
                    lawyerId,
                    action: "LAWYER_REPORT_SENT_TO_USER",
                    description: "Legal report was sent to the user.",
                    session
                });

                return { complaint };
            }
        );

        const { complaint } = result;

        if (!complaint) {
            const existing = await Complaint.findOne({
                _id: id,
                assignedLawyer: lawyerId
            }).select("user lawyerReport");

            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: "Case not found"
                });
            }

            if (!existing.user) {
                return res.status(400).json({
                    success: false,
                    message: "This manually created case has no linked user"
                });
            }

            if (!existing.lawyerReport?.approvedByLawyer) {
                return res.status(400).json({
                    success: false,
                    message: "Report must be approved before sending"
                });
            }

            return res.status(409).json({
                success: false,
                message: "Report has already been sent"
            });
        }

        await createUserNotification({
            complaint,
            title: "Legal Report Sent",
            message: "Your lawyer has sent the approved legal report to you."
        });

        await createAdminNotification({
            complaint,
            title: "Legal Report Sent",
            message: `Lawyer ${getLawyerName(req, lawyerId)} sent the approved legal report to the user for case ${complaint._id}.`
        });

        return res.status(200).json({
            success: true,
            message: "Legal report sent to user successfully",
            report: complaint.lawyerReport
        });
    } catch (error) {
        console.error("SEND LAWYER REPORT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send legal report"
        });
    }
};

// ==========================================
// DOWNLOAD LEGAL REPORT PDF
// GET /api/lawyer-cases/:id/report/pdf
// USER ONLY
// ==========================================

const downloadLegalReportPdf = async (req, res) => {
    try {
        if (!req.user || req.user.role !== "user") {
            return res.status(403).json({
                success: false,
                message: "Only the case owner can download this report"
            });
        }

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        const complaint = await Complaint.findOne({
            _id: id,
            user: req.user._id
        })
            .populate("user", "name email phone")
            .populate("assignedLawyer", "name email");

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Case not found"
            });
        }

        const report = complaint.lawyerReport;

        if (
            !report ||
            !report.approvedByLawyer ||
            !report.sentToUser
        ) {
            return res.status(403).json({
                success: false,
                message: "Approved and delivered legal report is not available"
            });
        }

        const doc = new PDFDocument({
            size: "A4",
            margin: 50,
            bufferPages: true
        });

        const safeCaseId = complaint._id.toString().slice(-8);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="SecureCircle-Legal-Report-${safeCaseId}.pdf"`
        );

        res.setHeader("Cache-Control", "private, no-store");

        doc.on("error", (error) => {
            console.error("LEGAL REPORT PDF STREAM ERROR:", error);

            if (!res.headersSent) {
                res.status(500).end();
            } else if (!res.destroyed) {
                res.destroy(error);
            }
        });

        doc.pipe(res);

        // ==========================================
        // PDF HEADER
        // ==========================================

        doc
            .fontSize(24)
            .font("Helvetica-Bold")
            .text("SecureCircle", { align: "center" });

        doc
            .moveDown(0.5)
            .fontSize(18)
            .text("LEGAL CASE REPORT", { align: "center" });

        doc
            .moveDown(0.5)
            .fontSize(10)
            .font("Helvetica")
            .text("Confidential Legal Assistance Document", {
                align: "center"
            });

        doc.moveDown();

        doc
            .moveTo(50, doc.y)
            .lineTo(545, doc.y)
            .stroke();

        doc.moveDown();

        // ==========================================
        // CASE INFORMATION
        // ==========================================

        doc
            .fontSize(14)
            .font("Helvetica-Bold")
            .text("Case Information");

        doc.moveDown(0.5);

        const caseInfo = [
            ["Case ID", complaint._id.toString()],
            ["Case Title", complaint.title || "N/A"],
            ["Category", complaint.category || "N/A"],
            ["Priority", complaint.priority || "N/A"],
            ["Status", complaint.status || "N/A"],
            [
                "Created On",
                complaint.createdAt
                    ? new Date(complaint.createdAt).toLocaleDateString()
                    : "N/A"
            ]
        ];

        caseInfo.forEach(([label, value]) => {
            doc
                .fontSize(10)
                .font("Helvetica-Bold")
                .text(`${label}: `, { continued: true })
                .font("Helvetica")
                .text(String(value));
        });

        doc.moveDown();

        // ==========================================
        // COMPLAINANT INFORMATION
        // ==========================================

        doc
            .fontSize(14)
            .font("Helvetica-Bold")
            .text("Complainant Information");

        doc.moveDown(0.5);

        const userName =
            complaint.user?.name ||
            complaint.complainant?.name ||
            "N/A";

        const userEmail =
            complaint.user?.email ||
            complaint.complainant?.email ||
            "N/A";

        const userPhone =
            complaint.user?.phone ||
            complaint.complainant?.phone ||
            "N/A";

        doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .text("Name: ", { continued: true })
            .font("Helvetica")
            .text(userName);

        doc
            .font("Helvetica-Bold")
            .text("Email: ", { continued: true })
            .font("Helvetica")
            .text(userEmail);

        doc
            .font("Helvetica-Bold")
            .text("Phone: ", { continued: true })
            .font("Helvetica")
            .text(userPhone);

        doc.moveDown();

        // ==========================================
        // CASE DESCRIPTION
        // ==========================================

        doc
            .fontSize(14)
            .font("Helvetica-Bold")
            .text("Case Description");

        doc.moveDown(0.5);

        doc
            .fontSize(10)
            .font("Helvetica")
            .text(
                complaint.description ||
                "No case description available."
            );

        doc.moveDown();

        // ==========================================
        // LEGAL REPORT
        // ==========================================

        const reportSections = [
            ["Case Summary", report.summary],
            ["Legal Issues", report.legalIssues],
            ["Recommended Next Steps", report.nextSteps],
            ["Additional Notes", report.additionalNotes]
        ];

        doc
            .fontSize(16)
            .font("Helvetica-Bold")
            .text("Legal Report");

        doc.moveDown(0.5);

        reportSections.forEach(([heading, content]) => {
            if (!content) return;

            doc
                .fontSize(12)
                .font("Helvetica-Bold")
                .text(heading);

            doc.moveDown(0.3);

            doc
                .fontSize(10)
                .font("Helvetica")
                .text(content);

            doc.moveDown(0.7);
        });

        // ==========================================
        // LAWYER INFORMATION
        // ==========================================

        doc
            .fontSize(14)
            .font("Helvetica-Bold")
            .text("Legal Assistance");

        doc.moveDown(0.5);

        doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .text("Lawyer: ", { continued: true })
            .font("Helvetica")
            .text(complaint.assignedLawyer?.name || "N/A");

        doc
            .font("Helvetica-Bold")
            .text("Email: ", { continued: true })
            .font("Helvetica")
            .text(complaint.assignedLawyer?.email || "N/A");

        doc.moveDown();

        // ==========================================
        // REPORT STATUS
        // ==========================================

        doc
            .fontSize(12)
            .font("Helvetica-Bold")
            .text("Report Status");

        doc.moveDown(0.4);

        doc
            .fontSize(10)
            .font("Helvetica")
            .text("Approved by Lawyer: Yes")
            .text("Sent to User: Yes");

        if (report.sentAt) {
            doc.text(
                `Sent On: ${new Date(
                    report.sentAt
                ).toLocaleString()}`
            );
        }

        // ==========================================
        // DISCLAIMER AND FOOTER
        // ==========================================

        doc.moveDown();

        doc
            .fontSize(9)
            .font("Helvetica-Oblique")
            .text(
                "This document is provided for informational and legal assistance purposes. " +
                "It does not constitute a court order or a substitute for independent legal advice."
            );

        doc.moveDown();

        doc
            .fontSize(9)
            .font("Helvetica")
            .text("Generated by SecureCircle", {
                align: "center"
            });

        doc
            .fontSize(8)
            .text(new Date().toLocaleString(), {
                align: "center"
            });

        doc.end();
    } catch (error) {
        console.error("DOWNLOAD LEGAL REPORT PDF ERROR:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Failed to generate legal report PDF"
            });
        }

        if (!res.destroyed) {
            res.destroy(error);
        }
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    createLawyerCase,
    getLawyerCases,
    getLawyerCaseById,
    acceptLawyerCase,
    updateLawyerCaseStatus,
    addLawyerNote,
    updateLawyerReport,
    getLawyerCaseHistory,
    approveLawyerReport,
    sendLawyerReportToUser,
    downloadLegalReportPdf
};
