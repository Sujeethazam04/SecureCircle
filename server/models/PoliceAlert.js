
const mongoose = require("mongoose");

// ==========================================
// POLICE ALERT SCHEMA
// ==========================================

const policeAlertSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        sos: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Sos",
            required: true
        },

        // ASSIGNED POLICE OFFICER
        assignedPolice: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // ASSIGNMENT TIMESTAMP
        assignedAt: {
            type: Date,
            default: null
        },

        // EMERGENCY LOCATION
        location: {
            latitude: {
                type: Number,
                required: true,
                min: -90,
                max: 90,
                validate: {
                    validator: Number.isFinite,
                    message: "Latitude must be a finite number"
                }
            },

            longitude: {
                type: Number,
                required: true,
                min: -180,
                max: 180,
                validate: {
                    validator: Number.isFinite,
                    message: "Longitude must be a finite number"
                }
            }
        },

        // ALERT STATUS
        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "resolved",
                "rejected",
                "cancelled"
            ],
            default: "pending",
            required: true
        },

        // ALERT MESSAGE
        message: {
            type: String,
            default: "Emergency Police Alert",
            trim: true,
            maxlength: 500
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// Only one active PoliceAlert per SOS.
// Historical resolved/rejected/cancelled alerts
// and legacy records without SOS references are excluded.
policeAlertSchema.index(
    {
        sos: 1
    },
    {
        unique: true,
        name: "unique_active_police_alert_per_sos",
        partialFilterExpression: {
            sos: {
                $type: "objectId"
            },
            status: {
                $in: ["pending", "accepted"]
            }
        }
    }
);

// Efficient assigned police alert lookup.
policeAlertSchema.index({
    assignedPolice: 1,
    status: 1
});

// SOS and user lookup.
policeAlertSchema.index({
    sos: 1,
    user: 1,
    createdAt: -1
});

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model(
    "PoliceAlert",
    policeAlertSchema
);
