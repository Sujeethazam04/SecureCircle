
const mongoose = require("mongoose");

// ==========================================
// CONSTANTS
// ==========================================

const MAX_EVIDENCE_FILES = 10;
const MAX_EVIDENCE_URL_LENGTH = 2048;
const MAX_EVIDENCE_TYPE_LENGTH = 100;

// ==========================================
// EVIDENCE SUB-SCHEMA
// ==========================================

const investigationEvidenceSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            trim: true,
            required: true,
            maxlength: MAX_EVIDENCE_URL_LENGTH,
            validate: {
                validator: (value) => {
                    try {
                        const parsedUrl = new URL(value);

                        return (
                            (parsedUrl.protocol === "http:" ||
                                parsedUrl.protocol === "https:") &&
                            Boolean(parsedUrl.hostname)
                        );
                    } catch {
                        return false;
                    }
                },
                message: "Evidence must contain a valid HTTP or HTTPS URL"
            }
        },

        type: {
            type: String,
            trim: true,
            required: true,
            minlength: 1,
            maxlength: MAX_EVIDENCE_TYPE_LENGTH,
            validate: {
                validator: (value) => (
                    typeof value === "string" &&
                    value.trim().length > 0
                ),
                message: "Evidence type is required"
            }
        }
    },
    {
        _id: false
    }
);

// ==========================================
// INVESTIGATION NOTE SCHEMA
// ==========================================

const investigationNoteSchema = new mongoose.Schema(
    {
        complaint: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Complaint",
            required: true
        },

        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        note: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 5000
        },

        evidence: {
            type: [investigationEvidenceSchema],
            default: [],
            validate: {
                validator: (items) => (
                    Array.isArray(items) &&
                    items.length <= MAX_EVIDENCE_FILES
                ),
                message: "Maximum 10 evidence files are allowed"
            }
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// INDEXES
// ==========================================

investigationNoteSchema.index({
    complaint: 1,
    createdAt: -1
});

investigationNoteSchema.index({
    addedBy: 1,
    createdAt: -1
});

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.InvestigationNote ||
    mongoose.model(
        "InvestigationNote",
        investigationNoteSchema
    );
