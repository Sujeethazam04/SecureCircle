const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        // ==========================================
        // BASIC USER INFORMATION
        // ==========================================

        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },

        password: {
            type: String,
            required: function () {
                return this.authProvider === "local";
            }
        },

        phone: {
            type: String,
            default: "",
            trim: true
        },

        profileImage: {
            type: String,
            default: ""
        },

        // ==========================================
        // USER ROLE
        // ==========================================

        role: {
            type: String,
            enum: [
                "user",
                "police",
                "hospital",
                "lawyer",
                "admin"
            ],
            default: "user"
        },

        // ==========================================
        // POLICE APPROVAL STATUS
        // ==========================================

        policeApprovalStatus: {
            type: String,
            enum: [
                "Not Required",
                "Pending",
                "Approved",
                "Rejected"
            ],
            default: function () {
                return this.role === "police"
                    ? "Pending"
                    : "Not Required";
            }
        },

        // ==========================================
        // LAWYER APPROVAL STATUS
        // ==========================================

        lawyerApprovalStatus: {
            type: String,
            enum: [
                "Not Required",
                "Pending",
                "Approved",
                "Rejected"
            ],
            default: function () {
                return this.role === "lawyer"
                    ? "Pending"
                    : "Not Required";
            }
        },

        // ==========================================
        // GOOGLE AUTHENTICATION
        // ==========================================

        googleId: {
            type: String,
            default: null
        },

        // ==========================================
        // AUTHENTICATION PROVIDER
        // ==========================================

        authProvider: {
            type: String,
            enum: [
                "local",
                "google",
                "email-otp"
            ],
            default: "local"
        },

        // ==========================================
        // TOKEN VERSION
        // Invalidates existing JWTs after password reset
        // ==========================================

        tokenVersion: {
            type: Number,
            default: 0,
            min: 0
        },

        // ==========================================
        // EMAIL OTP
        // ==========================================

        otp: {
            type: String,
            default: null
        },

        otpExpiry: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// EXPORT USER MODEL
// ==========================================

module.exports = mongoose.model("User", userSchema);