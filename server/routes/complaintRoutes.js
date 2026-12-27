
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER IMPORTS
// ==========================================

const {
    createComplaint,
    getMyComplaints,
    getComplaintById,
    getAllComplaints,
    updateComplaint,
    updateStatus,
    assignPolice,
    assignLawyer,
    getLawyerComplaints,
    getLawyerComplaintById,
    addLawyerNote,
    deleteComplaint,
    getComplaintHistory,
    addInvestigationNote,
    createLawyerCase
} = require("../controllers/complaintController");

// ==========================================
// MIDDLEWARE IMPORTS
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");

const upload = require("../middleware/upload");

const {
    isAdmin,
    isPoliceOrAdmin,
    isLawyer
} = require("../middleware/roleMiddleware");

// ==========================================
// USER ROLE MIDDLEWARE
// ==========================================

const isUser = (req, res, next) => {
    if (req.user?.role !== "user") {
        return res.status(403).json({
            success: false,
            message: "Access denied. User account required."
        });
    }

    next();
};

// ==========================================
// CREATE USER COMPLAINT
// USER ONLY
// ==========================================

router.post(
    "/",
    authMiddleware,
    isUser,
    upload.array("evidence", 5),
    createComplaint
);

// ==========================================
// USER COMPLAINTS
// USER ONLY
// ==========================================

router.get(
    "/my",
    authMiddleware,
    isUser,
    getMyComplaints
);

// ==========================================
// ALL COMPLAINTS
// POLICE + ADMIN
// ==========================================

router.get(
    "/all",
    authMiddleware,
    isPoliceOrAdmin,
    getAllComplaints
);

// ==========================================
// ASSIGN POLICE
// ADMIN ONLY
// ==========================================

router.put(
    "/assign/:id",
    authMiddleware,
    isAdmin,
    assignPolice
);

// ==========================================
// ASSIGN LAWYER
// ADMIN ONLY
// ==========================================

router.put(
    "/assign-lawyer/:id",
    authMiddleware,
    isAdmin,
    assignLawyer
);

// ==========================================
// CREATE LAWYER CASE
// LAWYER ONLY
// ==========================================

router.post(
    "/lawyer/create",
    authMiddleware,
    isLawyer,
    upload.array("evidence", 5),
    createLawyerCase
);

// ==========================================
// GET LAWYER ASSIGNED CASES
// LAWYER ONLY
// ==========================================

router.get(
    "/lawyer/my-cases",
    authMiddleware,
    isLawyer,
    getLawyerComplaints
);

// ==========================================
// GET LAWYER CASE DETAILS
// LAWYER ONLY
// ==========================================

router.get(
    "/lawyer/cases/:id",
    authMiddleware,
    isLawyer,
    getLawyerComplaintById
);

// ==========================================
// ADD LAWYER NOTE
// LAWYER ONLY
// ==========================================

router.post(
    "/lawyer/cases/:id/note",
    authMiddleware,
    isLawyer,
    addLawyerNote
);

// ==========================================
// UPDATE COMPLAINT STATUS
// POLICE + ADMIN
// ==========================================

router.put(
    "/status/:id",
    authMiddleware,
    isPoliceOrAdmin,
    updateStatus
);

// ==========================================
// GET COMPLAINT HISTORY
// AUTHENTICATED USERS
// CONTROLLER CHECKS OWNERSHIP / ASSIGNMENT
// ==========================================

router.get(
    "/history/:id",
    authMiddleware,
    getComplaintHistory
);

// ==========================================
// ADD INVESTIGATION NOTE
// POLICE + ADMIN
// ==========================================

router.post(
    "/investigation/:id",
    authMiddleware,
    isPoliceOrAdmin,
    addInvestigationNote
);

// ==========================================
// UPDATE COMPLAINT
// OWNER / ADMIN
// ==========================================

router.put(
    "/:id",
    authMiddleware,
    updateComplaint
);

// ==========================================
// DELETE COMPLAINT
// OWNER / ADMIN
// ==========================================

router.delete(
    "/:id",
    authMiddleware,
    deleteComplaint
);

// ==========================================
// GET SINGLE COMPLAINT
// KEEP THIS ROUTE AT THE END
// ==========================================

router.get(
    "/:id",
    authMiddleware,
    getComplaintById
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
