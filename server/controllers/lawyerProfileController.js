
const mongoose = require("mongoose");
const LawyerProfile = require("../models/LawyerProfile");
const User = require("../models/User");

// ==========================================
// CONSTANTS
// ==========================================

const FIELD_LIMITS = {
    name: 100,
    email: 254,
    phone: 20,
    barCouncilNumber: 100,
    licenseNumber: 100,
    specialization: 150,
    qualification: 200,
    address: 500,
    city: 100,
    state: 100,
    pincode: 10,
    bio: 5000
};

const ALLOWED_FIELDS = Object.keys(FIELD_LIMITS).concat([
    "experience"
]);

// ==========================================
// VALIDATE LAWYER
// ==========================================

const verifyLawyer = async (req, res) => {
    if (!req.user?._id || req.user.role !== "lawyer") {
        res.status(403).json({
            success: false,
            message: "Only lawyers can access this resource"
        });

        return null;
    }

    if (!mongoose.Types.ObjectId.isValid(req.user._id)) {
        res.status(401).json({
            success: false,
            message: "Invalid authenticated user"
        });

        return null;
    }

    const lawyer = await User.findOne({
        _id: req.user._id,
        role: "lawyer",
        lawyerApprovalStatus: "Approved"
    }).select("_id name email phone");

    if (!lawyer) {
        res.status(403).json({
            success: false,
            message: "Your lawyer account is not approved"
        });

        return null;
    }

    return lawyer;
};

// ==========================================
// VALIDATE REQUEST BODY
// ==========================================

const isPlainObject = (value) => {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        (
            Object.getPrototypeOf(value) === Object.prototype ||
            Object.getPrototypeOf(value) === null
        )
    );
};

// ==========================================
// SANITIZE PROFILE FIELDS
// ==========================================

const validateProfileData = (body) => {
    if (!isPlainObject(body)) {
        return {
            valid: false,
            message: "Invalid request body"
        };
    }

    const keys = Object.keys(body);

    if (
        keys.length === 0 ||
        keys.some((field) => !ALLOWED_FIELDS.includes(field))
    ) {
        return {
            valid: false,
            message: "Request contains unsupported or missing fields"
        };
    }

    const data = {};

    for (const [field, maxLength] of Object.entries(FIELD_LIMITS)) {
        if (body[field] === undefined) {
            continue;
        }

        if (typeof body[field] !== "string") {
            return {
                valid: false,
                message: `Invalid ${field} value`
            };
        }

        const value = body[field].trim();

        if (value.length > maxLength) {
            return {
                valid: false,
                message: `${field} cannot exceed ${maxLength} characters`
            };
        }

        data[field] = value;
    }

    if (
        typeof data.name !== "string" ||
        !data.name.trim()
    ) {
        return {
            valid: false,
            message: "Name is required"
        };
    }

    if (
        typeof data.email !== "string" ||
        !data.email.trim()
    ) {
        return {
            valid: false,
            message: "Email is required"
        };
    }

    data.email = data.email.toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        return {
            valid: false,
            message: "Enter a valid email address"
        };
    }

    if (body.experience !== undefined) {
        const experience =
            body.experience === ""
                ? 0
                : Number(body.experience);

        if (
            !Number.isFinite(experience) ||
            !Number.isInteger(experience) ||
            experience < 0 ||
            experience > 80
        ) {
            return {
                valid: false,
                message: "Experience must be a whole number between 0 and 80"
            };
        }

        data.experience = experience;
    }

    return {
        valid: true,
        data
    };
};

// ==========================================
// GET LAWYER PROFILE
// GET /api/lawyer-profile
// ==========================================

const getLawyerProfile = async (req, res) => {
    try {
        const lawyer = await verifyLawyer(req, res);

        if (!lawyer) return;

        const profile = await LawyerProfile.findOne({
            lawyer: lawyer._id
        }).populate(
            "lawyer",
            "name email phone role"
        );

        if (!profile) {
            return res.status(200).json({
                success: true,
                profile: null,
                message: "Lawyer profile not created yet"
            });
        }

        return res.status(200).json({
            success: true,
            profile
        });
    } catch (error) {
        console.error("GET LAWYER PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch lawyer profile"
        });
    }
};

// ==========================================
// CREATE / UPDATE LAWYER PROFILE
// PUT /api/lawyer-profile
// ==========================================

const updateLawyerProfile = async (req, res) => {
    try {
        const lawyer = await verifyLawyer(req, res);

        if (!lawyer) return;

        const validation = validateProfileData(req.body);

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                message: validation.message
            });
        }

        const lawyerId = lawyer._id;
        const profileData = {
            ...validation.data,
            profileCompleted: true
        };

        let profile = await LawyerProfile.findOne({
            lawyer: lawyerId
        });

        // ==========================================
        // CREATE PROFILE
        // ==========================================

        if (!profile) {
            try {
                profile = await LawyerProfile.create({
                    lawyer: lawyerId,
                    ...profileData
                });

                return res.status(201).json({
                    success: true,
                    message: "Lawyer profile created successfully",
                    profile
                });
            } catch (error) {
                // Another request may have created the profile.
                if (error.code !== 11000) {
                    throw error;
                }

                profile = await LawyerProfile.findOne({
                    lawyer: lawyerId
                });

                if (!profile) {
                    throw error;
                }
            }
        }

        // ==========================================
        // UPDATE PROFILE
        // ==========================================

        Object.assign(profile, profileData);

        await profile.save();

        return res.status(200).json({
            success: true,
            message: "Lawyer profile updated successfully",
            profile
        });
    } catch (error) {
        console.error("UPDATE LAWYER PROFILE ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A profile with conflicting unique information already exists"
            });
        }

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid lawyer profile information"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to save lawyer profile"
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    getLawyerProfile,
    updateLawyerProfile
};
