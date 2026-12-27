
const mongoose = require("mongoose");

// ==========================================
// NOTIFICATION SCHEMA
// ==========================================

const notificationSchema = new mongoose.Schema(
    {
        // ==========================================
        // USER
        // ==========================================

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // ==========================================
        // NOTIFICATION CONTENT
        // ==========================================

        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 200
        },

        message: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 3000
        },

        // ==========================================
        // NOTIFICATION TYPE
        // ==========================================

        type: {
            type: String,
            enum: [
                "COMPLAINT",
                "COMPLAINT_STATUS",
                "COMPLAINT_ASSIGNED",
                "POLICE_ASSIGNED",
                "SOS",
                "HOSPITAL_CASE",
                "CASE_RESOLVED",
                "GENERAL"
            ],
            default: "GENERAL",
            required: true
        },

        // ==========================================
        // RELATED RESOURCE
        // ==========================================

        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        referenceType: {
            type: String,
            enum: [
                "COMPLAINT",
                "SOS",
                "POLICE",
                "POLICE_ALERT",
                "HOSPITAL",
                "HOSPITAL_CASE",
                "GENERAL"
            ],
            default: "GENERAL",
            required: true
        },

        // ==========================================
        // READ STATUS
        // ==========================================

        isRead: {
            type: Boolean,
            default: false,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// User notifications sorted by latest first
notificationSchema.index({
    user: 1,
    createdAt: -1
});

// User unread notifications
notificationSchema.index({
    user: 1,
    isRead: 1,
    createdAt: -1
});

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.Notification ||
    mongoose.model("Notification", notificationSchema);
