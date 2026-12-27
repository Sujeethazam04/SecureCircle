
const mongoose = require("mongoose");

// =====================================
// SOS SCHEMA
// =====================================

const sosSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    location: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
    },

    message: {
      type: String,
      default: "Emergency SOS Alert",
      trim: true,
      maxlength: 500,
    },

    status: {
      type: String,
      enum: ["active", "resolved", "cancelled"],
      default: "active",
      required: true,
    },

    activatedAt: {
      type: Date,
      default: null,
    },

    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// =====================================
// PREVENT MULTIPLE ACTIVE SOS PER USER
// =====================================

sosSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "active",
    },
    name: "unique_active_sos_per_user",
  }
);

// =====================================
// EXPORT MODEL
// =====================================

module.exports = mongoose.model("Sos", sosSchema);
