
const mongoose = require("mongoose");

const policeProfileSchema = new mongoose.Schema(
    {
        // =====================================
        // LINKED POLICE USER
        // =====================================

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // =====================================
        // POLICE STATION DETAILS
        // =====================================

        stationName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 150
        },

        badgeNumber: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 100
        },

        phone: {
            type: String,
            trim: true,
            default: "",
            maxlength: 20,
            validate: {
                validator: (value) =>
                    !value || /^[0-9+()\-\s]+$/.test(value),
                message: "Invalid phone number"
            }
        },

        city: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        address: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        },

        assignedArea: {
            type: String,
            trim: true,
            default: "",
            maxlength: 200
        },

        // =====================================
        // DUTY STATUS
        // =====================================

        isAvailable: {
            type: Boolean,
            default: false,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// =====================================
// INDEXES
// =====================================

policeProfileSchema.index(
    { user: 1 },
    { unique: true, name: "unique_police_profile_user" }
);

policeProfileSchema.index(
    { badgeNumber: 1 },
    { unique: true, name: "unique_police_badge_number" }
);

policeProfileSchema.index(
    { isAvailable: 1 }
);

module.exports =
    mongoose.models.PoliceProfile ||
    mongoose.model("PoliceProfile", policeProfileSchema);
