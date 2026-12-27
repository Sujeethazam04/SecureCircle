
const mongoose = require("mongoose");

const HospitalProfile = require("../models/HospitalProfile");
const HospitalCase = require("../models/HospitalCase");
const User = require("../models/User");

const createNotification = require("../utils/createNotification");

// ==========================================
// CONSTANTS
// ==========================================

const HOSPITAL_STATUS_TRANSITIONS = {
    Pending: ["Accepted", "Rejected"],
    Accepted: ["Treatment", "Rejected"],
    Treatment: ["Resolved", "Rejected"],
    Resolved: [],
    Rejected: []
};

const PROFILE_FIELD_LIMITS = {
    hospitalName: 150,
    registrationNumber: 100,
    phone: 20,
    email: 254,
    address: 500,
    city: 100,
    state: 100,
    pincode: 10,
    profileImage: 2048
};

const PROFILE_ALLOWED_FIELDS = [
    ...Object.keys(PROFILE_FIELD_LIMITS),
    "latitude",
    "longitude",
    "emergencyAvailable"
];

const MEDICAL_FIELD_LIMITS = {
    initialCondition: 2000,
    symptoms: 3000,
    diagnosis: 3000,
    injuries: 3000,
    medicalFindings: 5000,
    treatmentDetails: 5000,
    procedures: 5000,
    medicalNotes: 5000,
    dischargeInstructions: 3000,
    followUpInstructions: 3000,
    finalCondition: 2000
};

const DOCTOR_FIELDS = [
    "doctorName",
    "registrationNumber",
    "specialization",
    "department"
];

const VITAL_FIELDS = [
    "bloodPressure",
    "pulse",
    "temperature",
    "oxygenSaturation",
    "respiratoryRate"
];

const MEDICINE_FIELDS = [
    "name",
    "dosage",
    "frequency",
    "duration",
    "instructions"
];

const TEST_FIELDS = [
    "testName",
    "result",
    "remarks"
];

const DOCTOR_LIMITS = {
    doctorName: 150,
    registrationNumber: 100,
    specialization: 150,
    department: 150
};

const VITAL_LIMITS = {
    bloodPressure: 50,
    pulse: 50,
    temperature: 50,
    oxygenSaturation: 50,
    respiratoryRate: 50
};

const MEDICINE_LIMITS = {
    name: 200,
    dosage: 100,
    frequency: 100,
    duration: 100,
    instructions: 1000
};

const TEST_LIMITS = {
    testName: 200,
    result: 2000,
    remarks: 1000
};

const MEDICAL_ALLOWED_FIELDS = [
    "status",
    "doctor",
    ...Object.keys(MEDICAL_FIELD_LIMITS),
    "vitals",
    "medicines",
    "tests"
];

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id) &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

// ==========================================
// HELPER: VALIDATE REQUEST BODY
// ==========================================

const isValidBody = (body) => {
    return (
        body !== null &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
};

const validateAllowedFields = (body, allowedFields) => {
    for (const field of Object.keys(body)) {
        if (!allowedFields.includes(field)) {
            return `Unsupported field: ${field}`;
        }
    }

    return null;
};

// ==========================================
// HELPER: VERIFY DATABASE ROLE
// ==========================================

const verifyDatabaseRole = async (req, res, allowedRoles) => {
    const userId = req.user?._id;

    if (!userId || !isValidObjectId(userId.toString())) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });

        return false;
    }

    const user = await User.findById(userId)
        .select("role policeApprovalStatus")
        .lean();

    if (!user) {
        res.status(401).json({
            success: false,
            message: "User account not found"
        });

        return false;
    }

    if (!allowedRoles.includes(user.role)) {
        res.status(403).json({
            success: false,
            message: "You are not authorized to perform this action"
        });

        return false;
    }

    req.verifiedUser = user;

    return true;
};

// ==========================================
// HELPER: VALIDATE TEXT
// ==========================================

const validateText = (value, fieldName, maxLength) => {
    if (typeof value !== "string") {
        return `${fieldName} must be a string`;
    }

    if (value.length > maxLength) {
        return `${fieldName} cannot exceed ${maxLength} characters`;
    }

    return null;
};

// ==========================================
// HELPER: VALIDATE BOOLEAN
// ==========================================

const parseBoolean = (value) => {
    if (typeof value === "boolean") {
        return {
            valid: true,
            value
        };
    }

    if (value === "true" || value === 1 || value === "1") {
        return {
            valid: true,
            value: true
        };
    }

    if (value === "false" || value === 0 || value === "0") {
        return {
            valid: true,
            value: false
        };
    }

    return {
        valid: false,
        value: null
    };
};

// ==========================================
// HELPER: VALIDATE COORDINATES
// ==========================================

const parseCoordinate = (value, fieldName, min, max) => {
    if (value === null || value === "") {
        return {
            valid: true,
            value: null
        };
    }

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return {
            valid: false,
            message: `${fieldName} must be a valid number`
        };
    }

    if (typeof value === "string" && !value.trim()) {
        return {
            valid: false,
            message: `${fieldName} must be a valid number`
        };
    }

    const number = Number(value);

    if (
        !Number.isFinite(number) ||
        number < min ||
        number > max
    ) {
        return {
            valid: false,
            message: `${fieldName} must be between ${min} and ${max}`
        };
    }

    return {
        valid: true,
        value: number
    };
};

const validateCoordinatePair = (latitude, longitude) => {
    const hasLatitude = latitude !== null;
    const hasLongitude = longitude !== null;

    if (hasLatitude !== hasLongitude) {
        return "Latitude and longitude must both be provided or both be empty";
    }

    return null;
};

// ==========================================
// HELPER: VALIDATE PROFILE FIELDS
// ==========================================

const validateProfileFields = (body) => {
    const unsupportedField = validateAllowedFields(
        body,
        PROFILE_ALLOWED_FIELDS
    );

    if (unsupportedField) {
        return unsupportedField;
    }

    for (const [field, maxLength] of Object.entries(
        PROFILE_FIELD_LIMITS
    )) {
        if (body[field] === undefined) {
            continue;
        }

        const error = validateText(
            body[field],
            field,
            maxLength
        );

        if (error) {
            return error;
        }
    }

    if (
        body.hospitalName !== undefined &&
        !body.hospitalName.trim()
    ) {
        return "Hospital name cannot be empty";
    }

    if (
        body.email !== undefined &&
        body.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
    ) {
        return "Please provide a valid email address";
    }

    return null;
};

// ==========================================
// HELPER: VALIDATE MEDICAL OBJECTS
// ==========================================

const validateMedicalObject = (
    value,
    fieldName,
    allowedFields,
    limits
) => {
    if (!isValidBody(value)) {
        return `${fieldName} must be a valid object`;
    }

    for (const key of Object.keys(value)) {
        if (!allowedFields.includes(key)) {
            return `Invalid field ${key} in ${fieldName}`;
        }

        const error = validateText(
            value[key],
            `${fieldName}.${key}`,
            limits[key]
        );

        if (error) {
            return error;
        }
    }

    return null;
};

// ==========================================
// HELPER: VALIDATE MEDICAL ARRAYS
// ==========================================

const validateMedicalArray = (
    items,
    fieldName,
    allowedFields,
    limits
) => {
    if (!Array.isArray(items)) {
        return `${fieldName} must be an array`;
    }

    if (items.length > 100) {
        return `${fieldName} cannot contain more than 100 items`;
    }

    for (let index = 0; index < items.length; index += 1) {
        const item = items[index];

        if (!isValidBody(item)) {
            return `${fieldName}[${index}] must be a valid object`;
        }

        for (const key of Object.keys(item)) {
            if (!allowedFields.includes(key)) {
                return `Invalid field ${key} in ${fieldName}[${index}]`;
            }

            const error = validateText(
                item[key],
                `${fieldName}[${index}].${key}`,
                limits[key]
            );

            if (error) {
                return error;
            }
        }
    }

    return null;
};

// ==========================================
// HELPER: SAFE NOTIFICATION
// ==========================================

const sendSafeNotification = async (
    userId,
    title,
    message,
    type,
    referenceId,
    referenceType = "HOSPITAL_CASE"
) => {
    if (!userId) {
        return;
    }

    try {
        await createNotification(
            userId,
            title,
            message,
            type,
            referenceId,
            referenceType
        );
    } catch (error) {
        console.error("HOSPITAL NOTIFICATION ERROR:", error);
    }
};

// ==========================================
// GET HOSPITAL PROFILE
// ==========================================

const getHospitalProfile = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const profile = await HospitalProfile.findOne({
            user: req.user._id
        }).populate("user", "name email phone role");

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Hospital profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            profile
        });
    } catch (error) {
        console.error("GET HOSPITAL PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch hospital profile"
        });
    }
};

// ==========================================
// CREATE HOSPITAL PROFILE
// ==========================================

const createHospitalProfile = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const body = req.body;

        if (!isValidBody(body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const profileValidationError =
            validateProfileFields(body);

        if (profileValidationError) {
            return res.status(400).json({
                success: false,
                message: profileValidationError
            });
        }

        const {
            hospitalName,
            registrationNumber,
            phone,
            email,
            address,
            city,
            state,
            pincode,
            latitude,
            longitude,
            emergencyAvailable,
            profileImage
        } = body;

        if (
            typeof hospitalName !== "string" ||
            !hospitalName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Hospital name is required"
            });
        }

        const existingProfile = await HospitalProfile.findOne({
            user: req.user._id
        });

        if (existingProfile) {
            return res.status(409).json({
                success: false,
                message: "Hospital profile already exists"
            });
        }

        const parsedLatitude = parseCoordinate(
            latitude === undefined ? null : latitude,
            "Latitude",
            -90,
            90
        );

        const parsedLongitude = parseCoordinate(
            longitude === undefined ? null : longitude,
            "Longitude",
            -180,
            180
        );

        if (!parsedLatitude.valid) {
            return res.status(400).json({
                success: false,
                message: parsedLatitude.message
            });
        }

        if (!parsedLongitude.valid) {
            return res.status(400).json({
                success: false,
                message: parsedLongitude.message
            });
        }

        const coordinateError = validateCoordinatePair(
            parsedLatitude.value,
            parsedLongitude.value
        );

        if (coordinateError) {
            return res.status(400).json({
                success: false,
                message: coordinateError
            });
        }

        let emergencyStatus = true;

        if (emergencyAvailable !== undefined) {
            const parsedBoolean = parseBoolean(emergencyAvailable);

            if (!parsedBoolean.valid) {
                return res.status(400).json({
                    success: false,
                    message: "emergencyAvailable must be true or false"
                });
            }

            emergencyStatus = parsedBoolean.value;
        }

        const profile = await HospitalProfile.create({
            user: req.user._id,
            hospitalName: hospitalName.trim(),
            registrationNumber: registrationNumber?.trim() || "",
            phone: phone?.trim() || "",
            email: email?.trim().toLowerCase() || "",
            address: address?.trim() || "",
            city: city?.trim() || "",
            state: state?.trim() || "",
            pincode: pincode?.trim() || "",
            latitude: parsedLatitude.value,
            longitude: parsedLongitude.value,
            emergencyAvailable: emergencyStatus,
            profileImage: profileImage?.trim() || ""
        });

        return res.status(201).json({
            success: true,
            message: "Hospital profile created successfully",
            profile
        });
    } catch (error) {
        console.error("CREATE HOSPITAL PROFILE ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Hospital profile already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital profile details"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create hospital profile"
        });
    }
};

// ==========================================
// UPDATE HOSPITAL PROFILE
// ==========================================

const updateHospitalProfile = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const body = req.body;

        if (!isValidBody(body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const profileValidationError =
            validateProfileFields(body);

        if (profileValidationError) {
            return res.status(400).json({
                success: false,
                message: profileValidationError
            });
        }

        const profile = await HospitalProfile.findOne({
            user: req.user._id
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Hospital profile not found"
            });
        }

        const hasLatitude = body.latitude !== undefined;
        const hasLongitude = body.longitude !== undefined;

        if (hasLatitude !== hasLongitude) {
            return res.status(400).json({
                success: false,
                message: "Latitude and longitude must be updated together"
            });
        }

        for (const field of Object.keys(PROFILE_FIELD_LIMITS)) {
            if (body[field] !== undefined) {
                profile[field] =
                    field === "email"
                        ? body[field].trim().toLowerCase()
                        : body[field].trim();
            }
        }

        if (hasLatitude && hasLongitude) {
            const latitude = parseCoordinate(
                body.latitude,
                "Latitude",
                -90,
                90
            );

            const longitude = parseCoordinate(
                body.longitude,
                "Longitude",
                -180,
                180
            );

            if (!latitude.valid) {
                return res.status(400).json({
                    success: false,
                    message: latitude.message
                });
            }

            if (!longitude.valid) {
                return res.status(400).json({
                    success: false,
                    message: longitude.message
                });
            }

            const coordinateError = validateCoordinatePair(
                latitude.value,
                longitude.value
            );

            if (coordinateError) {
                return res.status(400).json({
                    success: false,
                    message: coordinateError
                });
            }

            profile.latitude = latitude.value;
            profile.longitude = longitude.value;
        }

        if (body.emergencyAvailable !== undefined) {
            const parsedBoolean = parseBoolean(
                body.emergencyAvailable
            );

            if (!parsedBoolean.valid) {
                return res.status(400).json({
                    success: false,
                    message: "emergencyAvailable must be true or false"
                });
            }

            profile.emergencyAvailable = parsedBoolean.value;
        }

        await profile.save();

        return res.status(200).json({
            success: true,
            message: "Hospital profile updated successfully",
            profile
        });
    } catch (error) {
        console.error("UPDATE HOSPITAL PROFILE ERROR:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital profile details"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update hospital profile"
        });
    }
};

// ==========================================
// GET ALL HOSPITAL CASES
// ==========================================

const getHospitalCases = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const cases = await HospitalCase.find({
            hospital: req.user._id
        })
            .populate("patient", "name email phone profileImage")
            .populate("hospital", "name email phone")
            .populate("resolvedBy", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: cases.length,
            cases
        });
    } catch (error) {
        console.error("GET HOSPITAL CASES ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch hospital cases"
        });
    }
};

// ==========================================
// GET HOSPITAL CASE BY ID
// ==========================================

const getHospitalCaseById = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const caseId = req.params.id;

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        const hospitalCase = await HospitalCase.findOne({
            _id: caseId,
            hospital: req.user._id
        })
            .populate("patient", "name email phone profileImage")
            .populate("hospital", "name email phone")
            .populate("resolvedBy", "name email phone")
            .populate("sos");

        if (!hospitalCase) {
            return res.status(404).json({
                success: false,
                message: "Hospital case not found"
            });
        }

        return res.status(200).json({
            success: true,
            case: hospitalCase
        });
    } catch (error) {
        console.error("GET HOSPITAL CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch hospital case"
        });
    }
};

// ==========================================
// ACCEPT HOSPITAL CASE
// ATOMIC STATUS UPDATE
// ==========================================

const acceptHospitalCase = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const caseId = req.params.id;

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        const hospitalCase = await HospitalCase.findOneAndUpdate(
            {
                _id: caseId,
                hospital: req.user._id,
                status: "Pending"
            },
            {
                $set: {
                    status: "Accepted"
                },
                $inc: {
                    treatmentRevision: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!hospitalCase) {
            const existingCase = await HospitalCase.findOne({
                _id: caseId,
                hospital: req.user._id
            }).select("status");

            if (!existingCase) {
                return res.status(404).json({
                    success: false,
                    message: "Hospital case not found"
                });
            }

            return res.status(409).json({
                success: false,
                message: `Case cannot be accepted because current status is ${existingCase.status}`
            });
        }

        await sendSafeNotification(
            hospitalCase.patient,
            "Hospital Accepted Your Case",
            "The assigned hospital has accepted your emergency case.",
            "HOSPITAL_CASE",
            hospitalCase._id,
            "HOSPITAL_CASE"
        );

        return res.status(200).json({
            success: true,
            message: "Hospital case accepted successfully",
            case: hospitalCase
        });
    } catch (error) {
        console.error("ACCEPT HOSPITAL CASE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to accept hospital case"
        });
    }
};

// ==========================================
// UPDATE HOSPITAL CASE / MEDICAL REPORT
// ==========================================

const updateHospitalCaseStatus = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["hospital"]
        );

        if (!authorized) {
            return;
        }

        const hospitalId = req.user._id;
        const caseId = req.params.id;
        const body = req.body;

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        if (!isValidBody(body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const unsupportedField = validateAllowedFields(
            body,
            MEDICAL_ALLOWED_FIELDS
        );

        if (unsupportedField) {
            return res.status(400).json({
                success: false,
                message: unsupportedField
            });
        }

        if (Object.keys(body).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one update field is required"
            });
        }

        // ==========================================
        // FETCH CASE WITH CURRENT REVISION
        // ==========================================

        const existingCase = await HospitalCase.findOne({
            _id: caseId,
            hospital: hospitalId
        }).select("+treatmentRevision");

        if (!existingCase) {
            return res.status(404).json({
                success: false,
                message: "Hospital case not found"
            });
        }

        const previousStatus = existingCase.status;
        const currentRevision = existingCase.treatmentRevision;

        if (
            !Number.isSafeInteger(currentRevision) ||
            currentRevision < 0
        ) {
            return res.status(409).json({
                success: false,
                message: "Invalid case revision. Please refresh the case."
            });
        }

        const medicalFieldsProvided = Object.keys(body).some(
            (field) => field !== "status"
        );

        if (
            ["Resolved", "Rejected"].includes(previousStatus) &&
            medicalFieldsProvided
        ) {
            return res.status(409).json({
                success: false,
                message: "Medical records cannot be modified after case resolution or rejection"
            });
        }

        // ==========================================
        // VALIDATE STATUS TRANSITION
        // ==========================================

        let nextStatus = previousStatus;

        if (body.status !== undefined) {
            if (
                typeof body.status !== "string" ||
                !Object.prototype.hasOwnProperty.call(
                    HOSPITAL_STATUS_TRANSITIONS,
                    body.status
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid case status"
                });
            }

            nextStatus = body.status;

            if (
                nextStatus !== previousStatus &&
                !HOSPITAL_STATUS_TRANSITIONS[previousStatus]?.includes(
                    nextStatus
                )
            ) {
                return res.status(409).json({
                    success: false,
                    message: `Cannot change case status from ${previousStatus} to ${nextStatus}`
                });
            }
        }

        // ==========================================
        // PREPARE UPDATES
        // ==========================================

        const updates = {};

        if (body.status !== undefined) {
            updates.status = nextStatus;
        }

        // ==========================================
        // DOCTOR DETAILS
        // ==========================================

        if (body.doctor !== undefined) {
            const doctorError = validateMedicalObject(
                body.doctor,
                "doctor",
                DOCTOR_FIELDS,
                DOCTOR_LIMITS
            );

            if (doctorError) {
                return res.status(400).json({
                    success: false,
                    message: doctorError
                });
            }

            updates.doctor = {
                doctorName: body.doctor.doctorName?.trim() || "",
                registrationNumber:
                    body.doctor.registrationNumber?.trim() || "",
                specialization:
                    body.doctor.specialization?.trim() || "",
                department: body.doctor.department?.trim() || ""
            };
        }

        // ==========================================
        // MEDICAL TEXT FIELDS
        // ==========================================

        for (const [field, maxLength] of Object.entries(
            MEDICAL_FIELD_LIMITS
        )) {
            if (body[field] === undefined) {
                continue;
            }

            const error = validateText(
                body[field],
                field,
                maxLength
            );

            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error
                });
            }

            updates[field] = body[field].trim();
        }

        // ==========================================
        // VITALS
        // ==========================================

        if (body.vitals !== undefined) {
            const vitalsError = validateMedicalObject(
                body.vitals,
                "vitals",
                VITAL_FIELDS,
                VITAL_LIMITS
            );

            if (vitalsError) {
                return res.status(400).json({
                    success: false,
                    message: vitalsError
                });
            }

            updates.vitals = {
                bloodPressure:
                    body.vitals.bloodPressure?.trim() || "",
                pulse: body.vitals.pulse?.trim() || "",
                temperature:
                    body.vitals.temperature?.trim() || "",
                oxygenSaturation:
                    body.vitals.oxygenSaturation?.trim() || "",
                respiratoryRate:
                    body.vitals.respiratoryRate?.trim() || ""
            };
        }

        // ==========================================
        // MEDICINES
        // ==========================================

        if (body.medicines !== undefined) {
            const medicinesError = validateMedicalArray(
                body.medicines,
                "medicines",
                MEDICINE_FIELDS,
                MEDICINE_LIMITS
            );

            if (medicinesError) {
                return res.status(400).json({
                    success: false,
                    message: medicinesError
                });
            }

            updates.medicines = body.medicines.map((medicine) => ({
                name: medicine.name?.trim() || "",
                dosage: medicine.dosage?.trim() || "",
                frequency: medicine.frequency?.trim() || "",
                duration: medicine.duration?.trim() || "",
                instructions: medicine.instructions?.trim() || ""
            }));
        }

        // ==========================================
        // TESTS
        // ==========================================

        if (body.tests !== undefined) {
            const testsError = validateMedicalArray(
                body.tests,
                "tests",
                TEST_FIELDS,
                TEST_LIMITS
            );

            if (testsError) {
                return res.status(400).json({
                    success: false,
                    message: testsError
                });
            }

            updates.tests = body.tests.map((test) => ({
                testName: test.testName?.trim() || "",
                result: test.result?.trim() || "",
                remarks: test.remarks?.trim() || ""
            }));
        }

        // ==========================================
        // RESOLUTION DETAILS
        // ==========================================

        if (
            nextStatus === "Resolved" &&
            previousStatus !== "Resolved"
        ) {
            updates.resolvedBy = hospitalId;
            updates.resolvedAt = new Date();
        }

        // ==========================================
        // ATOMIC UPDATE WITH REVISION CHECK
        // ==========================================

        const hospitalCase = await HospitalCase.findOneAndUpdate(
            {
                _id: caseId,
                hospital: hospitalId,
                status: previousStatus,
                treatmentRevision: currentRevision
            },
            {
                $set: updates,
                $inc: {
                    treatmentRevision: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!hospitalCase) {
            return res.status(409).json({
                success: false,
                message: "Hospital case or medical records were updated by another request. Please refresh and try again."
            });
        }

        // ==========================================
        // NOTIFY PATIENT
        // ==========================================

        if (nextStatus !== previousStatus) {
            const patientNotifications = {
                Accepted: {
                    title: "Hospital Accepted Your Case",
                    message: "The assigned hospital has accepted your emergency case."
                },
                Treatment: {
                    title: "Treatment Started",
                    message: "The hospital has started treatment for your emergency case."
                },
                Resolved: {
                    title: "Hospital Case Resolved",
                    message: "Your hospital case has been resolved. Your medical report is now available."
                },
                Rejected: {
                    title: "Hospital Case Rejected",
                    message: "The assigned hospital has rejected your emergency case."
                }
            };

            const notificationDetails =
                patientNotifications[nextStatus];

            if (notificationDetails) {
                await sendSafeNotification(
                    hospitalCase.patient,
                    notificationDetails.title,
                    notificationDetails.message,
                    "HOSPITAL_CASE",
                    hospitalCase._id,
                    "HOSPITAL_CASE"
                );
            }
        }

        // ==========================================
        // NOTIFY ADMINS ON FIRST RESOLUTION
        // ==========================================

        if (
            nextStatus === "Resolved" &&
            previousStatus !== "Resolved"
        ) {
            try {
                const admins = await User.find({
                    role: "admin"
                })
                    .select("_id name email")
                    .lean();

                const hospitalName =
                    req.verifiedUser?.name ||
                    req.verifiedUser?.email ||
                    "a Hospital Officer";

                const adminResults = await Promise.allSettled(
                    admins.map((admin) =>
                        createNotification(
                            admin._id,
                            "Hospital Case Resolved",
                            `Hospital case ${hospitalCase._id} has been resolved by ${hospitalName}.`,
                            "CASE_RESOLVED",
                            hospitalCase._id,
                            "HOSPITAL_CASE"
                        )
                    )
                );

                adminResults.forEach((result, index) => {
                    if (result.status === "rejected") {
                        console.error(
                            "HOSPITAL ADMIN NOTIFICATION ERROR:",
                            admins[index].email || admins[index]._id,
                            result.reason
                        );
                    }
                });
            } catch (notificationError) {
                console.error(
                    "HOSPITAL ADMIN NOTIFICATION PROCESS ERROR:",
                    notificationError
                );
            }
        }

        return res.status(200).json({
            success: true,
            message:
                nextStatus === "Resolved" &&
                previousStatus !== "Resolved"
                    ? "Hospital case resolved successfully"
                    : "Hospital case updated successfully",
            case: hospitalCase
        });
    } catch (error) {
        console.error("UPDATE HOSPITAL CASE ERROR:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case details"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update hospital case"
        });
    }
};

// ==========================================
// GET USER HOSPITAL CASES
// USER: ONLY THEIR OWN CASES
// ==========================================

const getUserHospitalCases = async (req, res) => {
    try {
        const authorized = await verifyDatabaseRole(
            req,
            res,
            ["user"]
        );

        if (!authorized) {
            return;
        }

        const hospitalCases = await HospitalCase.find({
            patient: req.user._id
        })
            .populate("hospital", "name email phone")
            .populate("resolvedBy", "name email")
            .populate("sos")
            .sort({ createdAt: -1 });

        const hospitalUserIds = hospitalCases
            .map((item) => item.hospital?._id)
            .filter(Boolean);

        const hospitalProfiles = await HospitalProfile.find({
            user: { $in: hospitalUserIds }
        }).lean();

        const profileMap = new Map();

        hospitalProfiles.forEach((profile) => {
            profileMap.set(
                profile.user.toString(),
                profile
            );
        });

        const formattedCases = hospitalCases.map((item) => {
            const caseData = item.toObject();

            if (caseData.hospital) {
                const hospitalUserId =
                    caseData.hospital._id.toString();

                const hospitalProfile =
                    profileMap.get(hospitalUserId);

                if (hospitalProfile) {
                    caseData.hospital = {
                        ...caseData.hospital,
                        hospitalName: hospitalProfile.hospitalName,
                        registrationNumber:
                            hospitalProfile.registrationNumber,
                        phone:
                            hospitalProfile.phone ||
                            caseData.hospital.phone,
                        email:
                            hospitalProfile.email ||
                            caseData.hospital.email,
                        address: hospitalProfile.address,
                        city: hospitalProfile.city,
                        state: hospitalProfile.state,
                        pincode: hospitalProfile.pincode,
                        latitude: hospitalProfile.latitude,
                        longitude: hospitalProfile.longitude,
                        emergencyAvailable:
                            hospitalProfile.emergencyAvailable,
                        profileImage: hospitalProfile.profileImage
                    };
                }
            }

            return caseData;
        });

        return res.status(200).json({
            success: true,
            count: formattedCases.length,
            cases: formattedCases
        });
    } catch (error) {
        console.error("GET USER HOSPITAL CASES ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch hospital cases"
        });
    }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getHospitalProfile,
    createHospitalProfile,
    updateHospitalProfile,
    getHospitalCases,
    getHospitalCaseById,
    acceptHospitalCase,
    updateHospitalCaseStatus,
    getUserHospitalCases
};
