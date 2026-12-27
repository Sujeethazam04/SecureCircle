
const mongoose = require("mongoose");

// ==========================================
// COMPLAINANT SUB-SCHEMA
// ==========================================

const complainantSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            default: "",
            maxlength: 100
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
            maxlength: 254
        },

        phone: {
            type: String,
            trim: true,
            default: "",
            maxlength: 20
        }
    },
    {
        _id: false
    }
);

// ==========================================
// EVIDENCE SUB-SCHEMA
// ==========================================

const evidenceSchema = new mongoose.Schema(
    {
        // Retained temporarily for migration of existing public assets.
        // Never expose this URL in API JSON responses.
        url: {
            type: String,
            trim: true,
            maxlength: 2048,
            select: false
        },

        // Cloudinary asset identifier.
        publicId: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        },

        // Cloudinary resource type.
        resourceType: {
            type: String,
            enum: ["image", "video", "raw"],
            default: null
        },

        // Cloudinary file format.
        format: {
            type: String,
            trim: true,
            maxlength: 50,
            default: null
        },

        // Verified MIME type.
        type: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        }
    },
    {
        _id: false
    }
);

// ==========================================
// INVESTIGATION NOTE SUB-SCHEMA
// ==========================================

const caseNoteSchema = new mongoose.Schema(
    {
        note: {
            type: String,
            trim: true,
            maxlength: 5000
        },

        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        date: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

// ==========================================
// LOCATION SUB-SCHEMA
// ==========================================

const complaintLocationSchema = new mongoose.Schema(
    {
        latitude: {
            type: Number,
            min: -90,
            max: 90
        },

        longitude: {
            type: Number,
            min: -180,
            max: 180
        },

        address: {
            type: String,
            trim: true,
            maxlength: 500
        }
    },
    {
        _id: false
    }
);

// ==========================================
// LAWYER REPORT SUB-SCHEMA
// ==========================================

const lawyerReportSchema = new mongoose.Schema(
    {
        summary: {
            type: String,
            default: "",
            maxlength: 10000
        },

        legalIssues: {
            type: String,
            default: "",
            maxlength: 10000
        },

        nextSteps: {
            type: String,
            default: "",
            maxlength: 10000
        },

        additionalNotes: {
            type: String,
            default: "",
            maxlength: 10000
        },

        aiAssisted: {
            type: Boolean,
            default: false
        },

        approvedByLawyer: {
            type: Boolean,
            default: false
        },

        sentToUser: {
            type: Boolean,
            default: false
        },

        sentAt: {
            type: Date,
            default: null
        },

        updatedAt: {
            type: Date,
            default: null
        }
    },
    {
        _id: false
    }
);

// ==========================================
// COMPLAINT SCHEMA
// ==========================================

const complaintSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            index: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        caseSource: {
            type: String,
            enum: [
                "USER_CREATED",
                "ADMIN_ASSIGNED",
                "LAWYER_CREATED"
            ],
            default: "USER_CREATED"
        },

        complainant: {
            type: complainantSchema,
            default: () => ({})
        },

        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 10000
        },

        category: {
            type: String,
            enum: [
                "Harassment",
                "Stalking",
                "Domestic Violence",
                "Kidnapping",
                "Cyber Crime",
                "Other"
            ],
            default: "Other"
        },

        evidence: {
            type: [evidenceSchema],
            default: [],
            validate: {
                validator: (items) => items.length <= 10,
                message: "Maximum 10 evidence files are allowed"
            }
        },

        location: {
            type: complaintLocationSchema,
            default: undefined
        },

        priority: {
            type: String,
            enum: [
                "Low",
                "Medium",
                "High",
                "Emergency"
            ],
            default: "Medium"
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Accepted",
                "Under Investigation",
                "Resolved",
                "Rejected"
            ],
            default: "Pending",
            required: true
        },

        assignedPolice: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        assignedAt: {
            type: Date,
            default: null
        },

        assignedLawyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        lawyerAssignedAt: {
            type: Date,
            default: null
        },

        investigationNotes: {
            type: [caseNoteSchema],
            default: []
        },

        lawyerNotes: {
            type: [caseNoteSchema],
            default: []
        },

        lawyerReport: {
            type: lawyerReportSchema,
            default: () => ({})
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,

        toJSON: {
            transform: (doc, ret) => {
                if (Array.isArray(ret.evidence)) {
                    ret.evidence.forEach((item) => {
                        delete item.url;
                    });
                }

                return ret;
            }
        }
    }
);

// ==========================================
// INDEXES
// ==========================================

complaintSchema.index({
    user: 1,
    createdAt: -1
});

complaintSchema.index({
    assignedPolice: 1,
    status: 1,
    createdAt: -1
});

complaintSchema.index({
    assignedLawyer: 1,
    status: 1,
    createdAt: -1
});

complaintSchema.index({
    caseSource: 1,
    createdAt: -1
});

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports =
    mongoose.models.Complaint ||
    mongoose.model("Complaint", complaintSchema);
