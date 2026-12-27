
const mongoose = require("mongoose");

const lawyerProfileSchema = new mongoose.Schema(
    {
        lawyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254
        },

        phone: {
            type: String,
            trim: true,
            maxlength: 20
        },

        barCouncilNumber: {
            type: String,
            trim: true,
            maxlength: 100
        },

        licenseNumber: {
            type: String,
            trim: true,
            maxlength: 100
        },

        specialization: {
            type: String,
            trim: true,
            maxlength: 150
        },

        experience: {
            type: Number,
            min: 0,
            max: 80,
            default: 0,
            validate: {
                validator: Number.isInteger,
                message: "Experience must be a whole number"
            }
        },

        qualification: {
            type: String,
            trim: true,
            maxlength: 200
        },

        address: {
            type: String,
            trim: true,
            maxlength: 500
        },

        city: {
            type: String,
            trim: true,
            maxlength: 100
        },

        state: {
            type: String,
            trim: true,
            maxlength: 100
        },

        pincode: {
            type: String,
            trim: true,
            maxlength: 10
        },

        bio: {
            type: String,
            trim: true,
            maxlength: 5000
        },

        profileCompleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports =
    mongoose.models.LawyerProfile ||
    mongoose.model("LawyerProfile", lawyerProfileSchema);
