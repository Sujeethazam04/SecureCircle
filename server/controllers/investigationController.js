
const mongoose = require("mongoose");

const InvestigationNote = require("../models/InvestigationNote");
const Complaint = require("../models/Complaint");
const User = require("../models/User");

const addHistory = require("../utils/addHistory");

const MAX_NOTE_LENGTH = 5000;
const MAX_EVIDENCE_FILES = 10;

const isValidObjectId = (id) => (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
);

const verifyAuthorizedUser = async (req, res) => {
    if (!req.user || !req.user._id) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });

        return false;
    }

    if (!["police", "admin"].includes(req.user.role)) {
        res.status(403).json({
            success: false,
            message: "Only police or admin can access investigation notes"
        });

        return false;
    }

    const currentUser = await User.findById(req.user._id)
        .select("role policeApprovalStatus");

    if (!currentUser || currentUser.role !== req.user.role) {
        res.status(403).json({
            success: false,
            message: "Your account permissions are no longer valid"
        });

        return false;
    }

    if (
        currentUser.role === "police" &&
        currentUser.policeApprovalStatus !== "Approved"
    ) {
        res.status(403).json({
            success: false,
            message: "Your police account is not approved"
        });

        return false;
    }

    return true;
};

const validateNote = (note) => {
    if (typeof note !== "string") {
        return null;
    }

    const sanitizedNote = note.trim();

    if (
        !sanitizedNote ||
        sanitizedNote.length > MAX_NOTE_LENGTH
    ) {
        return null;
    }

    return sanitizedNote;
};

const canAccessComplaint = (complaint, user) => {
    if (user.role === "admin") {
        return true;
    }

    if (user.role !== "police" || !complaint.assignedPolice) {
        return false;
    }

    return (
        complaint.assignedPolice.toString() ===
        user._id.toString()
    );
};

const prepareEvidence = (files) => {
    if (!Array.isArray(files) || files.length > MAX_EVIDENCE_FILES) {
        return null;
    }

    const evidence = [];

    for (const file of files) {
        const url = file.path;
        const type =
            file.mimetype ||
            file.format ||
            file.resource_type;

        if (
            typeof url !== "string" ||
            typeof type !== "string" ||
            !type.trim()
        ) {
            return null;
        }

        try {
            const parsedUrl = new URL(url);

            if (
                !["http:", "https:"].includes(parsedUrl.protocol) ||
                !parsedUrl.hostname
            ) {
                return null;
            }
        } catch {
            return null;
        }

        evidence.push({
            url,
            type: type.trim()
        });
    }

    return evidence;
};

// ==========================================
// ADD INVESTIGATION NOTE
// ==========================================

const addInvestigationNote = async (req, res) => {
    try {
        const isAuthorized = await verifyAuthorizedUser(req, res);

        if (!isAuthorized) {
            return;
        }

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const allowedFields = ["complaintId", "note"];

        const hasInvalidFields = Object.keys(req.body).some(
            (field) => !allowedFields.includes(field)
        );

        if (hasInvalidFields) {
            return res.status(400).json({
                success: false,
                message: "Request contains unsupported fields"
            });
        }

        const { complaintId, note } = req.body;

        if (!isValidObjectId(complaintId)) {
            return res.status(400).json({
                success: false,
                message: "Valid complaint ID is required"
            });
        }

        const sanitizedNote = validateNote(note);

        if (!sanitizedNote) {
            return res.status(400).json({
                success: false,
                message: "Note must contain 1 to 5000 characters"
            });
        }

        const files = req.files || [];

        if (!Array.isArray(files) || files.length > MAX_EVIDENCE_FILES) {
            return res.status(400).json({
                success: false,
                message: "Maximum 10 evidence files are allowed"
            });
        }

        const evidence = prepareEvidence(files);

        if (!evidence) {
            return res.status(400).json({
                success: false,
                message: "Invalid evidence file information"
            });
        }

        const complaint = await Complaint.findById(complaintId);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!canAccessComplaint(complaint, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this complaint"
            });
        }

        const investigationNote = await InvestigationNote.create({
            complaint: complaint._id,
            addedBy: req.user._id,
            note: sanitizedNote,
            evidence
        });

        try {
            await addHistory(
                complaint._id,
                "NOTE_ADDED",
                "Investigation note added",
                req.user._id
            );
        } catch (historyError) {
            console.error(
                "INVESTIGATION HISTORY ERROR:",
                historyError
            );
        }

        return res.status(201).json({
            success: true,
            message: "Investigation note added successfully",
            investigationNote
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
// GET INVESTIGATION NOTES
// ==========================================

const getInvestigationNotes = async (req, res) => {
    try {
        const isAuthorized = await verifyAuthorizedUser(req, res);

        if (!isAuthorized) {
            return;
        }

        const complaintId = req.params.id;

        if (!isValidObjectId(complaintId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID"
            });
        }

        const complaint = await Complaint.findById(complaintId);

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found"
            });
        }

        if (!canAccessComplaint(complaint, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this complaint"
            });
        }

        const notes = await InvestigationNote.find({
            complaint: complaint._id
        })
            .populate("addedBy", "name email")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: notes.length,
            notes
        });
    } catch (error) {
        console.error("GET INVESTIGATION NOTES ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch investigation notes"
        });
    }
};

module.exports = {
    addInvestigationNote,
    getInvestigationNotes
};
