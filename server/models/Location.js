
const mongoose = require("mongoose");

// ==========================================
// LOCATION SCHEMA
// ==========================================

const locationSchema = new mongoose.Schema(
    {
        // ==========================================
        // LOCATION OWNER
        // ==========================================

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        // ==========================================
        // LATITUDE
        // ==========================================

        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90,
            validate: {
                validator: Number.isFinite,
                message: "Invalid latitude value"
            }
        },

        // ==========================================
        // LONGITUDE
        // ==========================================

        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180,
            validate: {
                validator: Number.isFinite,
                message: "Invalid longitude value"
            }
        },

        // ==========================================
        // LOCATION ACCURACY
        // ==========================================

        accuracy: {
            type: Number,
            default: null,
            min: 0,
            max: 100000,
            validate: {
                validator: (value) => {
                    return (
                        value === null ||
                        (
                            typeof value === "number" &&
                            Number.isFinite(value)
                        )
                    );
                },
                message: "Invalid location accuracy"
            }
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// ONE LOCATION RECORD PER USER
// ==========================================

locationSchema.index(
    { user: 1 },
    {
        unique: true,
        name: "unique_location_per_user"
    }
);

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.Location ||
    mongoose.model("Location", locationSchema);
