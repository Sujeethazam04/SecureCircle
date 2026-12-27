
const mongoose = require("mongoose");

// ==========================================
// HOSPITAL PROFILE SCHEMA
// ==========================================

const hospitalProfileSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },

        hospitalName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        registrationNumber: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        phone: {
            type: String,
            trim: true,
            default: "",
            maxlength: 20
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
            maxlength: 254,
            validate: {
                validator: (value) => {
                    if (!value) return true;

                    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
                },
                message: "Please provide a valid hospital email address"
            }
        },

        address: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        },

        city: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        state: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        pincode: {
            type: String,
            trim: true,
            default: "",
            maxlength: 10
        },

        // ==========================================
        // HOSPITAL LOCATION
        // ==========================================

        latitude: {
            type: Number,
            default: null,
            min: -90,
            max: 90
        },

        longitude: {
            type: Number,
            default: null,
            min: -180,
            max: 180
        },

        // ==========================================
        // EMERGENCY AVAILABILITY
        // ==========================================

        emergencyAvailable: {
            type: Boolean,
            default: true
        },

        // ==========================================
        // PROFILE IMAGE
        // ==========================================

        profileImage: {
            type: String,
            default: "",
            maxlength: 2048
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model(
    "HospitalProfile",
    hospitalProfileSchema
);
