
const mongoose = require("mongoose");

// ==========================================
// AUDIT TRAIL CONSTANTS
// ==========================================

const MAX_AUDIT_ENTRIES = 100;
const MAX_CHANGED_FIELDS = 15;

const ALLOWED_CHANGED_FIELDS = [
    "doctorName",
    "doctorRegistrationNumber",
    "department",
    "specialization",
    "diagnosis",
    "treatment",
    "medicines",
    "medicalNotes",
    "treatmentDate",
    "isDeleted"
];

// ==========================================
// AUDIT TRAIL SUB-SCHEMA
// ==========================================

const treatmentAuditSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            enum: ["created", "updated", "deleted"],
            required: true
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        performedAt: {
            type: Date,
            default: Date.now,
            required: true,
            validate: {
                validator: (value) => (
                    value instanceof Date &&
                    !Number.isNaN(value.getTime()) &&
                    value <= new Date()
                ),
                message: "Audit timestamp cannot be in the future"
            }
        },

        changedFields: {
            type: [{
                type: String,
                enum: ALLOWED_CHANGED_FIELDS
            }],
            default: [],
            validate: [
                {
                    validator: (fields) => (
                        Array.isArray(fields) &&
                        fields.length <= MAX_CHANGED_FIELDS
                    ),
                    message: "Too many changed fields in audit entry"
                },
                {
                    validator: (fields) => (
                        new Set(fields).size === fields.length
                    ),
                    message: "Duplicate changed fields are not allowed"
                }
            ]
        }
    },
    {
        _id: false
    }
);

// ==========================================
// HOSPITAL TREATMENT SCHEMA
// ==========================================

const hospitalTreatmentSchema = new mongoose.Schema(
    {
        hospitalCase: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "HospitalCase",
            required: true
        },

        hospital: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        patient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        doctorName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 150
        },

        doctorRegistrationNumber: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        department: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        specialization: {
            type: String,
            trim: true,
            default: "",
            maxlength: 150
        },

        diagnosis: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        },

        treatment: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 5000
        },

        medicines: {
            type: String,
            trim: true,
            default: "",
            maxlength: 5000
        },

        medicalNotes: {
            type: String,
            trim: true,
            default: "",
            maxlength: 5000
        },

        treatmentDate: {
            type: Date,
            default: Date.now,
            required: true,
            validate: {
                validator: (value) => (
                    value instanceof Date &&
                    !Number.isNaN(value.getTime()) &&
                    value <= new Date()
                ),
                message: "Treatment date cannot be in the future"
            }
        },

        auditTrail: {
            type: [treatmentAuditSchema],
            default: [],
            validate: {
                validator: (entries) => (
                    Array.isArray(entries) &&
                    entries.length <= MAX_AUDIT_ENTRIES
                ),
                message: `Audit trail cannot contain more than ${MAX_AUDIT_ENTRIES} entries`
            }
        },

        isDeleted: {
            type: Boolean,
            default: false,
            index: true
        },

        deletedAt: {
            type: Date,
            default: null
        },

        deletedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// INDEXES
// ==========================================

hospitalTreatmentSchema.index({
    hospital: 1,
    hospitalCase: 1,
    isDeleted: 1,
    treatmentDate: -1
});

hospitalTreatmentSchema.index({
    patient: 1,
    treatmentDate: -1
});

hospitalTreatmentSchema.index({
    hospital: 1,
    createdAt: -1
});

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.HospitalTreatment ||
    mongoose.model(
        "HospitalTreatment",
        hospitalTreatmentSchema
    );
