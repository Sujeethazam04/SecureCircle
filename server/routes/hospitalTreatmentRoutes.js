
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER IMPORTS
// ==========================================

const {
    addHospitalTreatment,
    getHospitalTreatmentHistory,
    getHospitalTreatmentById,
    updateHospitalTreatment,
    deleteHospitalTreatment
} = require("../controllers/hospitalTreatmentController");

// ==========================================
// MIDDLEWARE IMPORTS
// ==========================================

const protect = require("../middleware/authMiddleware");

// ==========================================
// HOSPITAL ROLE MIDDLEWARE
// ==========================================

const allowHospitalRole = (req, res, next) => {
    if (req.user?.role !== "hospital") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Hospital account required."
        });
    }

    next();
};

// ==========================================
// ADD TREATMENT
// ==========================================

router.post(
    "/cases/:id/treatments",
    protect,
    allowHospitalRole,
    addHospitalTreatment
);

// ==========================================
// GET TREATMENT HISTORY
// ==========================================

router.get(
    "/cases/:id/treatments",
    protect,
    allowHospitalRole,
    getHospitalTreatmentHistory
);

// ==========================================
// GET SINGLE TREATMENT
// ==========================================

router.get(
    "/treatments/:treatmentId",
    protect,
    allowHospitalRole,
    getHospitalTreatmentById
);

// ==========================================
// UPDATE TREATMENT
// ==========================================

router.put(
    "/treatments/:treatmentId",
    protect,
    allowHospitalRole,
    updateHospitalTreatment
);

// ==========================================
// DELETE TREATMENT
// ==========================================

router.delete(
    "/treatments/:treatmentId",
    protect,
    allowHospitalRole,
    deleteHospitalTreatment
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
