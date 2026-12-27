
const express = require("express");

const router = express.Router();

// ==========================================
// CONTROLLER IMPORTS
// ==========================================

const {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
} = require("../controllers/notificationController");

// ==========================================
// MIDDLEWARE IMPORT
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");

// ==========================================
// GET MY NOTIFICATIONS
// AUTHENTICATED USER
// ==========================================

router.get(
    "/",
    authMiddleware,
    getMyNotifications
);

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// AUTHENTICATED USER
// ==========================================

router.put(
    "/read-all",
    authMiddleware,
    markAllNotificationsAsRead
);

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// AUTHENTICATED USER
// ==========================================

router.put(
    "/:id/read",
    authMiddleware,
    markNotificationAsRead
);

// ==========================================
// DELETE SINGLE NOTIFICATION
// AUTHENTICATED USER
// ==========================================

router.delete(
    "/:id",
    authMiddleware,
    deleteNotification
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
