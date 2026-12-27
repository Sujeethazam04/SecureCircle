
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    downloadHospitalCaseReport,
    deleteHospitalCaseReport
} = require("../controllers/hospitalReportController");

// ==========================================
// REPORT ACCESS ROLE MIDDLEWARE
// ==========================================

const allowReportAccess = (req, res, next) => {
    const allowedRoles = ["user", "hospital"];

    if (!allowedRoles.includes(req.user?.role)) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to access medical reports"
        });
    }

    next();
};

// ==========================================
// DOWNLOAD MEDICAL REPORT
// ==========================================

router.get(
    "/cases/:id/pdf",
    protect,
    allowReportAccess,
    downloadHospitalCaseReport
);

// ==========================================
// SOFT DELETE MEDICAL REPORT
// ==========================================

router.delete(
    "/cases/:id/report",
    protect,
    allowReportAccess,
    deleteHospitalCaseReport
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
