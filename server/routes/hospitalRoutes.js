
const express = require("express");
const router = express.Router();

const {
  getHospitalProfile,
  createHospitalProfile,
  updateHospitalProfile,
  getHospitalCases,
  getHospitalCaseById,
  acceptHospitalCase,
  updateHospitalCaseStatus,
  getUserHospitalCases,
} = require("../controllers/hospitalController");

const protect = require("../middleware/authMiddleware");

// ==========================================
// ROLE MIDDLEWARE
// ==========================================

const allowHospitalRole = (req, res, next) => {
  if (req.user?.role !== "hospital") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Hospital account required.",
    });
  }

  next();
};

const allowUserRole = (req, res, next) => {
  if (req.user?.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "Access denied. User account required.",
    });
  }

  next();
};

// ==========================================
// HOSPITAL PROFILE
// ==========================================

router.get(
  "/profile",
  protect,
  allowHospitalRole,
  getHospitalProfile
);

router.post(
  "/profile",
  protect,
  allowHospitalRole,
  createHospitalProfile
);

router.put(
  "/profile",
  protect,
  allowHospitalRole,
  updateHospitalProfile
);

// ==========================================
// USER HOSPITAL CASES
// ==========================================

router.get(
  "/user-cases",
  protect,
  allowUserRole,
  getUserHospitalCases
);

// ==========================================
// HOSPITAL CASES
// ==========================================

router.get(
  "/cases",
  protect,
  allowHospitalRole,
  getHospitalCases
);

router.get(
  "/cases/:id",
  protect,
  allowHospitalRole,
  getHospitalCaseById
);

router.put(
  "/cases/:id/accept",
  protect,
  allowHospitalRole,
  acceptHospitalCase
);

router.put(
  "/cases/:id/status",
  protect,
  allowHospitalRole,
  updateHospitalCaseStatus
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
