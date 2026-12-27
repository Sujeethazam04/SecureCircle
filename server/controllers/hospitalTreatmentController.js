
const mongoose = require("mongoose");
const HospitalTreatment = require("../models/HospitalTreatment");
const HospitalCase = require("../models/HospitalCase");

// ==========================================
// CONSTANTS
// ==========================================

const MAX_AUDIT_ENTRIES = 100;

const fieldLimits = {
    doctorName: 150,
    doctorRegistrationNumber: 100,
    department: 100,
    specialization: 150,
    diagnosis: 2000,
    treatment: 5000,
    medicines: 5000,
    medicalNotes: 5000
};

const allowedFields = [
    ...Object.keys(fieldLimits),
    "treatmentDate"
];

const CLOSED_CASE_STATUSES = ["Resolved", "Rejected"];

// ==========================================
// CUSTOM ERROR
// ==========================================

class TreatmentOperationError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.name = "TreatmentOperationError";
    }
}

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidObjectId = (id) => (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
);

const getDocumentId = (document) => (
    document?._id?.toString() || document?.toString()
);

const validateTreatmentBody = (body = {}, isUpdate = false) => {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        return { error: "Invalid request body" };
    }

    const unexpectedFields = Object.keys(body).filter(
        (field) => !allowedFields.includes(field)
    );

    if (unexpectedFields.length > 0) {
        return {
            error: "Request contains unsupported fields"
        };
    }

    const fields = {};

    for (const field of allowedFields) {
        if (body[field] === undefined) {
            continue;
        }

        if (field === "treatmentDate") {
            if (
                typeof body[field] !== "string" &&
                typeof body[field] !== "number" &&
                !(body[field] instanceof Date)
            ) {
                return { error: "Invalid treatment date" };
            }

            const date = new Date(body[field]);
            const currentDate = new Date();

            if (
                Number.isNaN(date.getTime()) ||
                date > currentDate
            ) {
                return {
                    error: "Treatment date cannot be invalid or in the future"
                };
            }

            fields[field] = date;
            continue;
        }

        if (typeof body[field] !== "string") {
            return {
                error: `${field} must be a valid string`
            };
        }

        const value = body[field].trim();

        if (value.length > fieldLimits[field]) {
            return {
                error: `${field} cannot exceed ${fieldLimits[field]} characters`
            };
        }

        fields[field] = value;
    }

    if (!isUpdate) {
        if (
            !fields.doctorName ||
            fields.doctorName.length < 2
        ) {
            return {
                error: "Doctor name must contain at least 2 characters"
            };
        }

        if (!fields.treatment) {
            return {
                error: "Treatment details are required"
            };
        }
    }

    if (
        fields.doctorName !== undefined &&
        fields.doctorName.length < 2
    ) {
        return {
            error: "Doctor name must contain at least 2 characters"
        };
    }

    if (
        fields.treatment !== undefined &&
        !fields.treatment
    ) {
        return {
            error: "Treatment cannot be empty"
        };
    }

    if (isUpdate && Object.keys(fields).length === 0) {
        return {
            error: "At least one field is required for update"
        };
    }

    return { fields };
};

// ==========================================
// DATABASE TRANSACTION HELPERS
// ==========================================

const runTreatmentTransaction = async (callback) => {
    const session = await mongoose.startSession();

    try {
        let result;

        await session.withTransaction(async () => {
            result = await callback(session);
        });

        return result;
    } finally {
        await session.endSession();
    }
};

// Atomically checks case status and increments treatmentRevision.
// This coordinates treatment writes with concurrent case closure.
const lockEditableCase = async (
    caseId,
    hospitalId,
    session
) => {
    const hospitalCase = await HospitalCase.findOneAndUpdate(
        {
            _id: caseId,
            hospital: hospitalId,
            status: {
                $nin: CLOSED_CASE_STATUSES
            }
        },
        {
            $inc: {
                treatmentRevision: 1
            }
        },
        {
            new: true,
            runValidators: true,
            session
        }
    );

    if (!hospitalCase) {
        const existingCase = await HospitalCase.findOne({
            _id: caseId,
            hospital: hospitalId
        })
            .session(session)
            .select("_id status");

        if (!existingCase) {
            throw new TreatmentOperationError(
                404,
                "Hospital case not found"
            );
        }

        throw new TreatmentOperationError(
            409,
            "Treatment cannot be modified after case closure"
        );
    }

    return hospitalCase;
};

// ==========================================
// POPULATION HELPER
// ==========================================

const populateTreatment = (query) => (
    query
        .populate("patient", "name email phone profileImage")
        .populate("hospital", "name email phone role")
        .populate(
            "hospitalCase",
            "emergencyType severity status"
        )
);

// ==========================================
// ADD HOSPITAL TREATMENT
// ==========================================

const addHospitalTreatment = async (req, res) => {
    try {
        const hospitalId = req.user._id;
        const caseId = req.params.id;

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        const validation = validateTreatmentBody(
            req.body || {}
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const fields = validation.fields;

        const treatmentId = await runTreatmentTransaction(
            async (session) => {
                const hospitalCase = await lockEditableCase(
                    caseId,
                    hospitalId,
                    session
                );

                const [treatmentRecord] = await HospitalTreatment.create(
                    [{
                        hospitalCase: hospitalCase._id,
                        hospital: hospitalId,
                        patient: hospitalCase.patient,
                        doctorName: fields.doctorName,
                        doctorRegistrationNumber:
                            fields.doctorRegistrationNumber || "",
                        department: fields.department || "",
                        specialization: fields.specialization || "",
                        diagnosis: fields.diagnosis || "",
                        treatment: fields.treatment,
                        medicines: fields.medicines || "",
                        medicalNotes: fields.medicalNotes || "",
                        treatmentDate: fields.treatmentDate || new Date(),
                        auditTrail: [{
                            action: "created",
                            performedBy: hospitalId,
                            changedFields: Object.keys(fields)
                        }]
                    }],
                    { session }
                );

                return treatmentRecord._id;
            }
        );

        const populatedTreatment = await populateTreatment(
            HospitalTreatment.findById(treatmentId)
        );

        return res.status(201).json({
            success: true,
            message: "Treatment record added successfully",
            treatment: populatedTreatment
        });
    } catch (error) {
        console.error("ADD HOSPITAL TREATMENT ERROR:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Failed to add treatment record"
        });
    }
};

// ==========================================
// GET TREATMENT HISTORY
// ==========================================

const getHospitalTreatmentHistory = async (req, res) => {
    try {
        const hospitalId = req.user._id;
        const caseId = req.params.id;

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        const hospitalCase = await HospitalCase.findOne({
            _id: caseId,
            hospital: hospitalId
        }).select("_id patient");

        if (!hospitalCase) {
            return res.status(404).json({
                success: false,
                message: "Hospital case not found"
            });
        }

        const treatments = await populateTreatment(
            HospitalTreatment.find({
                hospitalCase: hospitalCase._id,
                hospital: hospitalId,
                patient: hospitalCase.patient,
                isDeleted: false
            }).sort({
                treatmentDate: -1,
                createdAt: -1
            })
        );

        return res.status(200).json({
            success: true,
            count: treatments.length,
            treatments
        });
    } catch (error) {
        console.error(
            "GET HOSPITAL TREATMENT HISTORY ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to get treatment history"
        });
    }
};

// ==========================================
// GET SINGLE TREATMENT
// ==========================================

const getHospitalTreatmentById = async (req, res) => {
    try {
        const hospitalId = req.user._id;
        const treatmentId = req.params.treatmentId;

        if (!isValidObjectId(treatmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid treatment record ID"
            });
        }

        const treatmentRecord = await HospitalTreatment.findOne({
            _id: treatmentId,
            hospital: hospitalId,
            isDeleted: false
        });

        if (!treatmentRecord) {
            return res.status(404).json({
                success: false,
                message: "Treatment record not found"
            });
        }

        const hospitalCase = await HospitalCase.findOne({
            _id: treatmentRecord.hospitalCase,
            hospital: hospitalId,
            patient: treatmentRecord.patient
        }).select("_id");

        if (!hospitalCase) {
            return res.status(404).json({
                success: false,
                message: "Linked hospital case not found"
            });
        }

        const treatment = await populateTreatment(
            HospitalTreatment.findById(treatmentRecord._id)
        );

        return res.status(200).json({
            success: true,
            treatment
        });
    } catch (error) {
        console.error("GET HOSPITAL TREATMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to get treatment record"
        });
    }
};

// ==========================================
// UPDATE TREATMENT
// ==========================================

const updateHospitalTreatment = async (req, res) => {
    try {
        const hospitalId = req.user._id;
        const treatmentId = req.params.treatmentId;

        if (!isValidObjectId(treatmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid treatment record ID"
            });
        }

        const validation = validateTreatmentBody(
            req.body || {},
            true
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const fields = validation.fields;

        const updatedTreatmentId = await runTreatmentTransaction(
            async (session) => {
                const existingTreatment = await HospitalTreatment.findOne({
                    _id: treatmentId,
                    hospital: hospitalId,
                    isDeleted: false
                }).session(session);

                if (!existingTreatment) {
                    throw new TreatmentOperationError(
                        404,
                        "Treatment record not found"
                    );
                }

                const hospitalCase = await lockEditableCase(
                    existingTreatment.hospitalCase,
                    hospitalId,
                    session
                );

                if (
                    getDocumentId(hospitalCase.patient) !==
                    getDocumentId(existingTreatment.patient)
                ) {
                    throw new TreatmentOperationError(
                        404,
                        "Linked hospital case not found"
                    );
                }

                const updatedTreatment =
                    await HospitalTreatment.findOneAndUpdate(
                        {
                            _id: treatmentId,
                            hospital: hospitalId,
                            hospitalCase: hospitalCase._id,
                            patient: hospitalCase.patient,
                            isDeleted: false
                        },
                        {
                            $set: fields,
                            $push: {
                                auditTrail: {
                                    $each: [{
                                        action: "updated",
                                        performedBy: hospitalId,
                                        changedFields: Object.keys(fields)
                                    }],
                                    $slice: -MAX_AUDIT_ENTRIES
                                }
                            }
                        },
                        {
                            new: true,
                            runValidators: true,
                            session
                        }
                    );

                if (!updatedTreatment) {
                    throw new TreatmentOperationError(
                        409,
                        "Treatment record changed. Please refresh."
                    );
                }

                return updatedTreatment._id;
            }
        );

        const updatedTreatment = await populateTreatment(
            HospitalTreatment.findById(updatedTreatmentId)
        );

        return res.status(200).json({
            success: true,
            message: "Treatment record updated successfully",
            treatment: updatedTreatment
        });
    } catch (error) {
        console.error("UPDATE HOSPITAL TREATMENT ERROR:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Failed to update treatment record"
        });
    }
};

// ==========================================
// SOFT DELETE TREATMENT
// ==========================================

const deleteHospitalTreatment = async (req, res) => {
    try {
        const hospitalId = req.user._id;
        const treatmentId = req.params.treatmentId;

        if (!isValidObjectId(treatmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid treatment record ID"
            });
        }

        await runTreatmentTransaction(async (session) => {
            const existingTreatment = await HospitalTreatment.findOne({
                _id: treatmentId,
                hospital: hospitalId,
                isDeleted: false
            }).session(session);

            if (!existingTreatment) {
                throw new TreatmentOperationError(
                    404,
                    "Treatment record not found"
                );
            }

            const hospitalCase = await lockEditableCase(
                existingTreatment.hospitalCase,
                hospitalId,
                session
            );

            if (
                getDocumentId(hospitalCase.patient) !==
                getDocumentId(existingTreatment.patient)
            ) {
                throw new TreatmentOperationError(
                    404,
                    "Linked hospital case not found"
                );
            }

            const treatment = await HospitalTreatment.findOneAndUpdate(
                {
                    _id: treatmentId,
                    hospital: hospitalId,
                    hospitalCase: hospitalCase._id,
                    patient: hospitalCase.patient,
                    isDeleted: false
                },
                {
                    $set: {
                        isDeleted: true,
                        deletedAt: new Date(),
                        deletedBy: hospitalId
                    },
                    $push: {
                        auditTrail: {
                            $each: [{
                                action: "deleted",
                                performedBy: hospitalId,
                                changedFields: ["isDeleted"]
                            }],
                            $slice: -MAX_AUDIT_ENTRIES
                        }
                    }
                },
                {
                    new: true,
                    runValidators: true,
                    session
                }
            );

            if (!treatment) {
                throw new TreatmentOperationError(
                    409,
                    "Treatment record changed. Please refresh."
                );
            }
        });

        return res.status(200).json({
            success: true,
            message: "Treatment record archived successfully"
        });
    } catch (error) {
        console.error("DELETE HOSPITAL TREATMENT ERROR:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Failed to archive treatment record"
        });
    }
};

// ==========================================
// MODULE EXPORTS
// ==========================================

module.exports = {
    addHospitalTreatment,
    getHospitalTreatmentHistory,
    getHospitalTreatmentById,
    updateHospitalTreatment,
    deleteHospitalTreatment
};
