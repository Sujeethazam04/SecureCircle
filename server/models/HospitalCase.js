
const mongoose = require("mongoose");

// ==========================================
// MEDICINE SCHEMA
// ==========================================

const medicineSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            maxlength: 200,
            default: ""
        },
        dosage: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },
        frequency: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },
        duration: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },
        instructions: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        }
    },
    { _id: false }
);

// ==========================================
// TEST SCHEMA
// ==========================================

const testSchema = new mongoose.Schema(
    {
        testName: {
            type: String,
            trim: true,
            maxlength: 200,
            default: ""
        },
        result: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },
        remarks: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        }
    },
    { _id: false }
);

// ==========================================
// DOCTOR DETAILS
// ==========================================

const doctorDetailsSchema = new mongoose.Schema(
    {
        doctorName: {
            type: String,
            trim: true,
            maxlength: 150,
            default: ""
        },
        registrationNumber: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },
        specialization: {
            type: String,
            trim: true,
            maxlength: 150,
            default: ""
        },
        department: {
            type: String,
            trim: true,
            maxlength: 150,
            default: ""
        }
    },
    { _id: false }
);

// ==========================================
// VITALS
// ==========================================

const vitalsSchema = new mongoose.Schema(
    {
        bloodPressure: {
            type: String,
            trim: true,
            maxlength: 50,
            default: ""
        },
        pulse: {
            type: String,
            trim: true,
            maxlength: 50,
            default: ""
        },
        temperature: {
            type: String,
            trim: true,
            maxlength: 50,
            default: ""
        },
        oxygenSaturation: {
            type: String,
            trim: true,
            maxlength: 50,
            default: ""
        },
        respiratoryRate: {
            type: String,
            trim: true,
            maxlength: 50,
            default: ""
        }
    },
    { _id: false }
);

// ==========================================
// HOSPITAL CASE SCHEMA
// ==========================================

const hospitalCaseSchema = new mongoose.Schema(
    {
        // ==========================================
        // PATIENT
        // ==========================================

        patient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // ==========================================
        // ASSIGNED HOSPITAL
        // ==========================================

        hospital: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // ==========================================
        // RELATED SOS
        // ==========================================

        sos: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Sos",
            default: null
        },

        // ==========================================
        // EMERGENCY INFORMATION
        // ==========================================

        emergencyType: {
            type: String,
            enum: [
                "Accident",
                "Injury",
                "Domestic Violence",
                "Medical Emergency",
                "Other"
            ],
            required: true
        },

        description: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        severity: {
            type: String,
            enum: [
                "Low",
                "Medium",
                "High",
                "Critical"
            ],
            default: "Medium",
            required: true
        },

        // ==========================================
        // LOCATION
        // ==========================================

        location: {
            latitude: {
                type: Number,
                default: null,
                min: -90,
                max: 90,
                validate: {
                    validator: (value) =>
                        value === null || Number.isFinite(value),
                    message: "Latitude must be a valid number"
                }
            },

            longitude: {
                type: Number,
                default: null,
                min: -180,
                max: 180,
                validate: {
                    validator: (value) =>
                        value === null || Number.isFinite(value),
                    message: "Longitude must be a valid number"
                }
            },

            address: {
                type: String,
                trim: true,
                maxlength: 500,
                default: ""
            }
        },

        // ==========================================
        // CASE STATUS
        // ==========================================

        status: {
            type: String,
            enum: [
                "Pending",
                "Accepted",
                "Treatment",
                "Resolved",
                "Rejected"
            ],
            default: "Pending",
            required: true
        },

        // ==========================================
        // TREATMENT CONCURRENCY CONTROL
        // ==========================================

        treatmentRevision: {
            type: Number,
            default: 0,
            min: 0,
            select: false
        },

        // ==========================================
        // DOCTOR DETAILS
        // ==========================================

        doctor: {
            type: doctorDetailsSchema,
            default: () => ({})
        },

        // ==========================================
        // MEDICAL EXAMINATION
        // ==========================================

        initialCondition: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        symptoms: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: ""
        },

        vitals: {
            type: vitalsSchema,
            default: () => ({})
        },

        // ==========================================
        // DIAGNOSIS
        // ==========================================

        diagnosis: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: ""
        },

        injuries: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: ""
        },

        medicalFindings: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        // ==========================================
        // TREATMENT
        // ==========================================

        treatmentDetails: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        procedures: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        // ==========================================
        // MEDICINES
        // ==========================================

        medicines: {
            type: [medicineSchema],
            default: [],
            validate: {
                validator: (value) =>
                    Array.isArray(value) && value.length <= 100,
                message: "Medicines cannot contain more than 100 items"
            }
        },

        // ==========================================
        // MEDICAL TESTS
        // ==========================================

        tests: {
            type: [testSchema],
            default: [],
            validate: {
                validator: (value) =>
                    Array.isArray(value) && value.length <= 100,
                message: "Tests cannot contain more than 100 items"
            }
        },

        // ==========================================
        // MEDICAL NOTES
        // ==========================================

        medicalNotes: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        // ==========================================
        // DISCHARGE INFORMATION
        // ==========================================

        dischargeInstructions: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: ""
        },

        followUpInstructions: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: ""
        },

        // ==========================================
        // FINAL CONDITION
        // ==========================================

        finalCondition: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        // ==========================================
        // RESOLUTION
        // ==========================================

        resolvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        resolvedAt: {
            type: Date,
            default: null
        },

        // ==========================================
        // REPORT MANAGEMENT
        // ==========================================

        reportDeleted: {
            type: Boolean,
            default: false
        },

        reportDeletedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// COMPOUND INDEXES
// ==========================================

hospitalCaseSchema.index({
    hospital: 1,
    createdAt: -1
});

hospitalCaseSchema.index({
    patient: 1,
    createdAt: -1
});

// ==========================================
// PREVENT DUPLICATE HOSPITAL CASES
// FOR THE SAME SOS
// ==========================================

hospitalCaseSchema.index(
    {
        sos: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            sos: {
                $type: "objectId"
            }
        },
        name: "unique_hospital_case_per_sos"
    }
);

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model(
    "HospitalCase",
    hospitalCaseSchema
);
