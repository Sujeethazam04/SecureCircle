
const Notification = require("../models/Notification");

// ==========================================
// VALIDATE MONGODB OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return /^[0-9a-fA-F]{24}$/.test(id);
};

// ==========================================
// GET MY NOTIFICATIONS
// ==========================================

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            user: req.user._id
        })
            .sort({ createdAt: -1 })
            .limit(50);

        return res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });
    } catch (error) {
        console.error("GET NOTIFICATIONS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch notifications"
        });
    }
};

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// ==========================================

const markNotificationAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID"
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: id,
                user: req.user._id
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });
    } catch (error) {
        console.error("MARK NOTIFICATION READ ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark notification as read"
        });
    }
};

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// ==========================================

const markAllNotificationsAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                user: req.user._id,
                isRead: false
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                runValidators: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read"
        });
    } catch (error) {
        console.error("MARK ALL NOTIFICATIONS READ ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark notifications as read"
        });
    }
};

// ==========================================
// DELETE SINGLE NOTIFICATION
// ==========================================

const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID"
            });
        }

        const notification = await Notification.findOneAndDelete({
            _id: id,
            user: req.user._id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully"
        });
    } catch (error) {
        console.error("DELETE NOTIFICATION ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete notification"
        });
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
};
