
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER
// ==========================================

const {
    getLawyerProfile,
    updateLawyerProfile
} = require("../controllers/lawyerProfileController");

// ==========================================
// MIDDLEWARE
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");

const {
    isLawyer
} = require("../middleware/roleMiddleware");

// ==========================================
// GET LAWYER PROFILE
// GET /api/lawyer-profile
// ==========================================

router.get(
    "/",
    authMiddleware,
    isLawyer,
    getLawyerProfile
);

// ==========================================
// CREATE / UPDATE LAWYER PROFILE
// PUT /api/lawyer-profile
// ==========================================

router.put(
    "/",
    authMiddleware,
    isLawyer,
    updateLawyerProfile
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
