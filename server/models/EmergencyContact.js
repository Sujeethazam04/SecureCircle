
const mongoose = require("mongoose");

// ==========================================
// EMERGENCY CONTACT SCHEMA
// ==========================================

const emergencyContactSchema = new mongoose.Schema(
    {
        // ==========================================
        // CONTACT OWNER
        // ==========================================

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // ==========================================
        // CONTACT PERSON NAME
        // ==========================================

        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        // ==========================================
        // PHONE NUMBER
        // ==========================================

        phone: {
            type: String,
            required: true,
            trim: true,
            minlength: 7,
            maxlength: 20,
            match: /^[0-9+()\-\s]+$/
        },

        // ==========================================
        // RELATION
        // ==========================================

        relation: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 50
        },

        // ==========================================
        // OPTIONAL EMAIL
        // ==========================================

        email: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: 254,
            default: "",
            validate: {
                validator: (value) => {
                    return (
                        !value ||
                        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
                    );
                },
                message: "Please provide a valid email address"
            }
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// UNIQUE PHONE PER USER
// ==========================================

emergencyContactSchema.index(
    {
        user: 1,
        phone: 1
    },
    {
        unique: true,
        name: "unique_emergency_contact_phone_per_user"
    }
);

// ==========================================
// USER CONTACT LOOKUP
// ==========================================

emergencyContactSchema.index({
    user: 1,
    createdAt: -1
});

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.EmergencyContact ||
    mongoose.model("EmergencyContact", emergencyContactSchema);
