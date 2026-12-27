const Notification = require("../models/Notification");
const { sendNotification } = require("./socket");

// =====================================================
// CREATE NOTIFICATION
// =====================================================

const createNotification = async (
    userId,
    title,
    message,
    type,
    referenceId = null,
    referenceType = "GENERAL"
) => {
    const notification = await Notification.create({
        user: userId,
        title,
        message,
        type,
        referenceId,
        referenceType
    });

    // Send real-time notification
    sendNotification(
        userId,
        notification
    );

    return notification;
};

module.exports = createNotification;