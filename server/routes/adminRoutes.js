
const express = require("express");
const router = express.Router();

const {
    getAllLawyers,
    getAllRegisteredLawyers,
    getPendingLawyers,
    approveLawyer,
    rejectLawyer,
    getAdminProfile,
    updateAdminProfile,
    getPendingPolice,
    approvePolice,
    rejectPolice,
    getPoliceDutyOverview,
} = require("../controllers/adminController");

const {
    getAdminPoliceAlerts,
    getAssignablePoliceOfficers,
    assignPoliceToAlert,
} = require("../controllers/adminPoliceAlertController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================================
// ADMIN ROLE CHECK
// ==========================================

const isAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access only",
        });
    }

    next();
};

// All routes require authentication and admin access.
router.use(authMiddleware, isAdmin);

// ==========================================
// ADMIN PROFILE
// ==========================================

router.get("/profile", getAdminProfile);
router.put("/profile", updateAdminProfile);

// ==========================================
// LAWYER MANAGEMENT
// ==========================================

// Existing endpoint: approved lawyers for case assignment
router.get("/lawyers", getAllLawyers);

// New endpoint: all registered lawyers for admin management
router.get("/lawyers/registered", getAllRegisteredLawyers);

// Pending lawyer approvals
router.get("/lawyers/pending", getPendingLawyers);

router.put("/lawyers/:id/approve", approveLawyer);
router.put("/lawyers/:id/reject", rejectLawyer);

// ==========================================
// POLICE APPROVAL
// ==========================================

router.get("/police/pending", getPendingPolice);
router.put("/police/:id/approve", approvePolice);
router.put("/police/:id/reject", rejectPolice);

// ==========================================
// POLICE DUTY MONITORING
// ==========================================

router.get("/police/duty", getPoliceDutyOverview);

// ==========================================
// ADMIN SOS MANAGEMENT
// ==========================================

router.get("/police-alerts", getAdminPoliceAlerts);

router.get(
    "/police-alerts/available-officers",
    getAssignablePoliceOfficers
);

router.put(
    "/police-alerts/:id/assign",
    assignPoliceToAlert
);

module.exports = router;
