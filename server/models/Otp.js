const mongoose = require("mongoose");

// ==========================================
// OTP SCHEMA
// ==========================================

const otpSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254
        },

        // Never store the original OTP.
        otpHash: {
            type: String,
            required: true,
            select: false
        },

        purpose: {
            type: String,
            enum: ["email-login", "password-reset"],
            default: "email-login",
            required: true
        },

        attempts: {
            type: Number,
            default: 0,
            min: 0
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// ONE ACTIVE OTP PER EMAIL AND PURPOSE
// ==========================================

otpSchema.index(
    {
        email: 1,
        purpose: 1
    },
    {
        unique: true
    }
);

// ==========================================
// AUTOMATIC EXPIRED OTP CLEANUP
// ==========================================

otpSchema.index(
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

module.exports = mongoose.model("Otp", otpSchema);