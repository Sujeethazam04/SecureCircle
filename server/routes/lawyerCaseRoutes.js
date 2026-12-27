
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

// =====================================================
// CASE CONTROLLER
// =====================================================

const {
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
} = require("../controllers/lawyerCaseController");

// =====================================================
// MODEL
// =====================================================

const User = require("../models/User");

// =====================================================
// MIDDLEWARE
// =====================================================

const authMiddleware = require("../middleware/authMiddleware");
const { isLawyer } = require("../middleware/roleMiddleware");

// =====================================================
// VALIDATE OBJECT ID
// =====================================================

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id) &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

// =====================================================
// DATABASE-VERIFIED USER-ONLY MIDDLEWARE
// =====================================================

const userOnly = async (req, res, next) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const userId = req.user._id.toString();

        if (!isValidObjectId(userId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication"
            });
        }

        const currentUser = await User.findById(userId)
            .select("role");

        if (!currentUser) {
            return res.status(401).json({
                success: false,
                message: "User account not found"
            });
        }

        if (currentUser.role !== "user") {
            return res.status(403).json({
                success: false,
                message: "Only users can download legal reports"
            });
        }

        return next();
    } catch (error) {
        console.error(
            "User authorization error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to verify user authorization"
        });
    }
};

// =====================================================
// CREATE MANUAL LAWYER CASE
// POST /api/lawyer-cases/create
// =====================================================

router.post(
    "/create",
    authMiddleware,
    isLawyer,
    createLawyerCase
);

// =====================================================
// GET ALL LAWYER CASES
// GET /api/lawyer-cases
// =====================================================

router.get(
    "/",
    authMiddleware,
    isLawyer,
    getLawyerCases
);

// =====================================================
// DOWNLOAD LEGAL REPORT PDF
// GET /api/lawyer-cases/:id/report/pdf
// USER ONLY
// =====================================================

router.get(
    "/:id/report/pdf",
    authMiddleware,
    userOnly,
    downloadLegalReportPdf
);

// =====================================================
// ACCEPT LAWYER CASE
// PUT /api/lawyer-cases/:id/accept
// =====================================================

router.put(
    "/:id/accept",
    authMiddleware,
    isLawyer,
    acceptLawyerCase
);

// =====================================================
// UPDATE CASE STATUS
// PUT /api/lawyer-cases/:id/status
// =====================================================

router.put(
    "/:id/status",
    authMiddleware,
    isLawyer,
    updateLawyerCaseStatus
);

// =====================================================
// ADD LAWYER NOTE
// PUT /api/lawyer-cases/:id/notes
// =====================================================

router.put(
    "/:id/notes",
    authMiddleware,
    isLawyer,
    addLawyerNote
);

// =====================================================
// UPDATE LAWYER REPORT
// PUT /api/lawyer-cases/:id/report
// =====================================================

router.put(
    "/:id/report",
    authMiddleware,
    isLawyer,
    updateLawyerReport
);

// =====================================================
// GET CASE HISTORY
// GET /api/lawyer-cases/:id/history
// =====================================================

router.get(
    "/:id/history",
    authMiddleware,
    isLawyer,
    getLawyerCaseHistory
);

// =====================================================
// APPROVE LEGAL REPORT
// PUT /api/lawyer-cases/:id/report/approve
// =====================================================

router.put(
    "/:id/report/approve",
    authMiddleware,
    isLawyer,
    approveLawyerReport
);

// =====================================================
// SEND LEGAL REPORT TO USER
// PUT /api/lawyer-cases/:id/report/send
// =====================================================

router.put(
    "/:id/report/send",
    authMiddleware,
    isLawyer,
    sendLawyerReportToUser
);

// =====================================================
// GET SINGLE LAWYER CASE
// GET /api/lawyer-cases/:id
// =====================================================

router.get(
    "/:id",
    authMiddleware,
    isLawyer,
    getLawyerCaseById
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;
