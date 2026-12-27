
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER IMPORTS
// ==========================================

const {
    addEmergencyContact,
    getMyEmergencyContacts,
    updateEmergencyContact,
    deleteEmergencyContact
} = require("../controllers/emergencyContactController");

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
// ADD EMERGENCY CONTACT
// USER ONLY
// ==========================================

router.post(
    "/",
    authMiddleware,
    isUser,
    addEmergencyContact
);

// ==========================================
// GET MY EMERGENCY CONTACTS
// USER ONLY
// ==========================================

router.get(
    "/",
    authMiddleware,
    isUser,
    getMyEmergencyContacts
);

// ==========================================
// UPDATE EMERGENCY CONTACT
// USER ONLY
// ==========================================

router.put(
    "/:id",
    authMiddleware,
    isUser,
    updateEmergencyContact
);

// ==========================================
// DELETE EMERGENCY CONTACT
// USER ONLY
// ==========================================

router.delete(
    "/:id",
    authMiddleware,
    isUser,
    deleteEmergencyContact
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
