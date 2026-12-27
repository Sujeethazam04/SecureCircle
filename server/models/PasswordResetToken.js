const mongoose = require("mongoose");

const passwordResetTokenSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            index: true
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true
        },

        expiresAt: {
            type: Date,
            required: true
        },

        // Prevents concurrent reuse while password is being updated.
        usedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// AUTOMATIC EXPIRED TOKEN CLEANUP
// ==========================================

passwordResetTokenSchema.index(
    {
        expiresAt: 1
    },
    {
        expireAfterSeconds: 0
    }
);

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model(
    "PasswordResetToken",
    passwordResetTokenSchema
);