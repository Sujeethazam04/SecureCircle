
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER IMPORT
// ==========================================

const {
    updateLocation
} = require("../controllers/locationController");

// ==========================================
// MIDDLEWARE IMPORT
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");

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
// UPDATE LIVE LOCATION
// USER ONLY
// ==========================================

router.put(
    "/update",
    authMiddleware,
    isUser,
    updateLocation
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
