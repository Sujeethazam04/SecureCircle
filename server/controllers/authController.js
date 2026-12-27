const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const User = require("../models/User");
const Otp = require("../models/Otp");
const PasswordResetToken = require("../models/PasswordResetToken");
const transporter = require("../config/mailConfig");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

// ==========================================
// JWT TOKEN
// ==========================================

const generateToken = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {
            id: user._id.toString(),
            role: user.role,
            tokenVersion: Number(user.tokenVersion || 0)
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d",
            algorithm: "HS256"
        }
    );
};

// ==========================================
// OTP HASHING
// ==========================================

const hashOTP = (otp) => {
    const secret =
        process.env.OTP_HASH_SECRET || process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("OTP_HASH_SECRET is not configured");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
};

// ==========================================
// APPROVAL CHECKS
// ==========================================

const blockUnapprovedPolice = (user, res) => {
    if (user.role !== "police") return false;

    const status = user.policeApprovalStatus || "Pending";

    if (status === "Approved") return false;

    res.status(403).json({
        success: false,
        policeApprovalStatus: status,
        message:
            status === "Rejected"
                ? "Your police account has been rejected. Please contact the administrator."
                : "Your police account is awaiting admin approval."
    });

    return true;
};

const blockUnapprovedLawyer = (user, res) => {
    if (user.role !== "lawyer") return false;

    const status = user.lawyerApprovalStatus || "Pending";

    if (status === "Approved") return false;

    res.status(403).json({
        success: false,
        lawyerApprovalStatus: status,
        message:
            status === "Rejected"
                ? "Your lawyer account has been rejected. Please contact the administrator."
                : "Your lawyer account is awaiting admin approval."
    });

    return true;
};

const blockUnapprovedProfessional = (user, res) => {
    if (blockUnapprovedPolice(user, res)) return true;
    if (blockUnapprovedLawyer(user, res)) return true;

    return false;
};

// ==========================================
// AUTH RESPONSE USER
// ==========================================

const formatAuthUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    profileImage: user.profileImage || "",
    role: user.role,
    policeApprovalStatus:
        user.policeApprovalStatus || "Not Required",
    lawyerApprovalStatus:
        user.lawyerApprovalStatus || "Not Required"
});

// ==========================================
// OTP GENERATOR
// ==========================================

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// ==========================================
// CREATE OR REPLACE OTP
// One active OTP per email and purpose
// ==========================================

const saveOtpRecord = async (email, purpose, otpHash, expiresAt) => {
    const filter = {
        email,
        purpose
    };

    const update = {
        $set: {
            otpHash,
            expiresAt,
            attempts: 0
        }
    };

    try {
        return await Otp.findOneAndUpdate(
            filter,
            update,
            {
                new: true,
                upsert: true,
                setDefaultsOnInsert: true,
                runValidators: true
            }
        );
    } catch (error) {
        // Handle a concurrent upsert against the unique index.
        if (error.code !== 11000) {
            throw error;
        }

        return Otp.findOneAndUpdate(
            filter,
            update,
            {
                new: true,
                runValidators: true
            }
        );
    }
};

// ==========================================
// VERIFY OTP RECORD
// Atomic attempt counting and consumption
// ==========================================

const consumeOTP = async (email, purpose, otp) => {
    const otpHash = hashOTP(otp);
    const now = new Date();

    const record = await Otp.findOne({
        email,
        purpose,
        expiresAt: {
            $gt: now
        },
        attempts: {
            $lt: MAX_OTP_ATTEMPTS
        }
    }).select("+otpHash");

    if (!record) {
        return {
            success: false,
            reason: "invalid"
        };
    }

    // ==========================================
    // WRONG OTP
    // ==========================================

    if (record.otpHash !== otpHash) {
        const updatedRecord = await Otp.findOneAndUpdate(
            {
                _id: record._id,
                expiresAt: {
                    $gt: new Date()
                },
                attempts: {
                    $lt: MAX_OTP_ATTEMPTS
                }
            },
            {
                $inc: {
                    attempts: 1
                }
            },
            {
                new: true
            }
        );

        if (!updatedRecord) {
            return {
                success: false,
                reason: "invalid"
            };
        }

        if (updatedRecord.attempts >= MAX_OTP_ATTEMPTS) {
            await Otp.deleteOne({
                _id: updatedRecord._id,
                attempts: {
                    $gte: MAX_OTP_ATTEMPTS
                }
            });

            return {
                success: false,
                reason: "attempts"
            };
        }

        return {
            success: false,
            reason: "invalid"
        };
    }

    // ==========================================
    // CORRECT OTP
    // Only one concurrent request can consume it.
    // ==========================================

    const consumedRecord = await Otp.findOneAndDelete({
        _id: record._id,
        email,
        purpose,
        otpHash,
        expiresAt: {
            $gt: new Date()
        },
        attempts: {
            $lt: MAX_OTP_ATTEMPTS
        }
    });

    if (!consumedRecord) {
        return {
            success: false,
            reason: "invalid"
        };
    }

    return {
        success: true
    };
};

// ==========================================
// REGISTER USER
// ==========================================

const registerUser = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            role
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const selectedRole = role || "user";

        const allowedRoles = [
            "user",
            "police",
            "hospital",
            "lawyer"
        ];

        if (!allowedRoles.includes(selectedRole)) {
            return res.status(403).json({
                success: false,
                message: "Invalid or unauthorized registration role"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            phone: typeof phone === "string"
                ? phone.trim()
                : "",
            password: hashedPassword,
            role: selectedRole,
            authProvider: "local",
            tokenVersion: 0,
            policeApprovalStatus:
                selectedRole === "police"
                    ? "Pending"
                    : "Not Required",
            lawyerApprovalStatus:
                selectedRole === "lawyer"
                    ? "Pending"
                    : "Not Required"
        });

        let message = "User registered successfully";

        if (selectedRole === "police") {
            message =
                "Police registration successful. Awaiting admin approval.";
        } else if (selectedRole === "lawyer") {
            message =
                "Lawyer registration successful. Awaiting admin approval.";
        }

        return res.status(201).json({
            success: true,
            message,
            user: formatAuthUser(user)
        });
    } catch (error) {
        console.error("REGISTER ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
};

// ==========================================
// LOGIN USER
// ==========================================

const loginUser = async (req, res) => {
    try {
        const {
            email,
            password
        } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !user.password) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (blockUnapprovedProfessional(user, res)) {
            return;
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: formatAuthUser(user)
        });
    } catch (error) {
        console.error("LOGIN ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};

// ==========================================
// GOOGLE LOGIN
// ==========================================

const googleLogin = async (req, res) => {
    try {
        const {
            idToken
        } = req.body;

        if (
            typeof idToken !== "string" ||
            !idToken ||
            !process.env.GOOGLE_CLIENT_ID
        ) {
            return res.status(400).json({
                success: false,
                message: "Google token or configuration is missing"
            });
        }

        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload?.email || !payload?.sub) {
            return res.status(400).json({
                success: false,
                message: "Invalid Google account"
            });
        }

        if (payload.email_verified !== true) {
            return res.status(401).json({
                success: false,
                message: "Google email is not verified"
            });
        }

        const normalizedEmail = payload.email.trim().toLowerCase();

        let user = await User.findOne({
            email: normalizedEmail
        });

        // ==========================================
        // CREATE GOOGLE USER
        // ==========================================

        if (!user) {
            try {
                user = await User.create({
                    name: payload.name || "Google User",
                    email: normalizedEmail,
                    password: await bcrypt.hash(
                        crypto.randomBytes(32).toString("hex"),
                        10
                    ),
                    googleId: payload.sub,
                    authProvider: "google",
                    role: "user",
                    tokenVersion: 0,
                    policeApprovalStatus: "Not Required",
                    lawyerApprovalStatus: "Not Required"
                });
            } catch (createError) {
                // Another simultaneous request may have created it.
                if (createError.code !== 11000) {
                    throw createError;
                }

                user = await User.findOne({
                    email: normalizedEmail
                });

                if (!user) {
                    throw createError;
                }
            }
        }

        // ==========================================
        // VERIFY GOOGLE ACCOUNT LINK
        // ==========================================

        if (user.googleId && user.googleId !== payload.sub) {
            return res.status(401).json({
                success: false,
                message: "This email is linked to a different Google account"
            });
        }

        if (!user.googleId) {
            const linkedUser = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    $or: [
                        {
                            googleId: null
                        },
                        {
                            googleId: {
                                $exists: false
                            }
                        }
                    ]
                },
                {
                    $set: {
                        googleId: payload.sub
                    }
                },
                {
                    new: true
                }
            );

            user = linkedUser || await User.findById(user._id);

            if (!user || user.googleId !== payload.sub) {
                return res.status(401).json({
                    success: false,
                    message: "This email is linked to a different Google account"
                });
            }
        }

        if (blockUnapprovedProfessional(user, res)) {
            return;
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Google login successful",
            token,
            user: formatAuthUser(user)
        });
    } catch (error) {
        console.error("GOOGLE LOGIN ERROR:", error);

        return res.status(401).json({
            success: false,
            message: "Google authentication failed"
        });
    }
};

// ==========================================
// TEST EMAIL CONFIGURATION
// ==========================================

const testEmail = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(404).json({
                success: false,
                message: "Route not found"
            });
        }

        if (!process.env.EMAIL_USER) {
            return res.status(500).json({
                success: false,
                message: "EMAIL_USER is not configured"
            });
        }

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER,
            subject: "SecureCircle Test Email",
            text: "Congratulations! Your email configuration is working."
        });

        return res.status(200).json({
            success: true,
            message: "Test email sent successfully"
        });
    } catch (error) {
        console.error("TEST EMAIL ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send test email"
        });
    }
};

// ==========================================
// SEND EMAIL OTP - LOGIN
// ==========================================

const sendEmailOTP = async (req, res) => {
    try {
        const {
            email
        } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            email.trim().length > 254
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email is required"
            });
        }

        if (!process.env.EMAIL_USER) {
            return res.status(500).json({
                success: false,
                message: "Email service is not configured"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const otp = generateOTP();
        const otpHash = hashOTP(otp);
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

        const otpRecord = await saveOtpRecord(
            normalizedEmail,
            "email-login",
            otpHash,
            expiresAt
        );

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: normalizedEmail,
                subject: "SecureCircle OTP Verification",
                text: `Your OTP is ${otp}. It is valid for 5 minutes.`
            });
        } catch (mailError) {
            await Otp.deleteOne({
                _id: otpRecord._id,
                otpHash,
                purpose: "email-login"
            });

            throw mailError;
        }

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully"
        });
    } catch (error) {
        console.error("SEND EMAIL OTP ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send OTP"
        });
    }
};

// ==========================================
// VERIFY EMAIL OTP - LOGIN
// ==========================================

const verifyEmailOtp = async (req, res) => {
    try {
        const {
            email,
            otp
        } = req.body;

        if (
            typeof email !== "string" ||
            typeof otp !== "string" ||
            !email.trim() ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email and 6-digit OTP are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await consumeOTP(
            normalizedEmail,
            "email-login",
            otp
        );

        if (!result.success) {
            return res.status(
                result.reason === "attempts" ? 429 : 400
            ).json({
                success: false,
                message:
                    result.reason === "attempts"
                        ? "Maximum OTP attempts exceeded. Request a new OTP."
                        : "Invalid or expired OTP"
            });
        }

        let user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            try {
                user = await User.create({
                    name: normalizedEmail.split("@")[0],
                    email: normalizedEmail,
                    password: await bcrypt.hash(
                        crypto.randomBytes(32).toString("hex"),
                        10
                    ),
                    authProvider: "email-otp",
                    role: "user",
                    tokenVersion: 0,
                    policeApprovalStatus: "Not Required",
                    lawyerApprovalStatus: "Not Required"
                });
            } catch (createError) {
                if (createError.code !== 11000) {
                    throw createError;
                }

                user = await User.findOne({
                    email: normalizedEmail
                });

                if (!user) {
                    throw createError;
                }
            }
        }

        if (blockUnapprovedProfessional(user, res)) {
            return;
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: formatAuthUser(user)
        });
    } catch (error) {
        console.error("VERIFY EMAIL OTP ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Email OTP verification failed"
        });
    }
};

// ==========================================
// FORGOT PASSWORD - SEND OTP
// ==========================================

const forgetPassword = async (req, res) => {
    try {
        const {
            email
        } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            email.trim().length > 254
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        // Do not reveal whether the account exists.
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If the account exists, an OTP will be sent"
            });
        }

        if (!process.env.EMAIL_USER) {
            return res.status(500).json({
                success: false,
                message: "Email service is not configured"
            });
        }

        const otp = generateOTP();
        const otpHash = hashOTP(otp);
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

        await PasswordResetToken.deleteMany({
            email: normalizedEmail
        });

        const otpRecord = await saveOtpRecord(
            normalizedEmail,
            "password-reset",
            otpHash,
            expiresAt
        );

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: normalizedEmail,
                subject: "Reset Password OTP",
                text: `Your password reset OTP is ${otp}. It is valid for 5 minutes.`
            });
        } catch (mailError) {
            await Otp.deleteOne({
                _id: otpRecord._id,
                otpHash,
                purpose: "password-reset"
            });

            throw mailError;
        }

        return res.status(200).json({
            success: true,
            message: "If the account exists, an OTP will be sent"
        });
    } catch (error) {
        console.error("FORGOT PASSWORD ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to process password reset request"
        });
    }
};

// ==========================================
// VERIFY FORGOT PASSWORD OTP
// ==========================================

const verifyForgotOtp = async (req, res) => {
    try {
        const {
            email,
            otp
        } = req.body;

        if (
            typeof email !== "string" ||
            typeof otp !== "string" ||
            !email.trim() ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email and 6-digit OTP are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const userExists = await User.exists({
            email: normalizedEmail
        });

        if (!userExists) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        const result = await consumeOTP(
            normalizedEmail,
            "password-reset",
            otp
        );

        if (!result.success) {
            return res.status(
                result.reason === "attempts" ? 429 : 400
            ).json({
                success: false,
                message:
                    result.reason === "attempts"
                        ? "Maximum OTP attempts exceeded. Request a new OTP."
                        : "Invalid or expired OTP"
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const expiresAt = new Date(
            Date.now() + RESET_TOKEN_EXPIRY_MS
        );

        await PasswordResetToken.deleteMany({
            email: normalizedEmail
        });

        await PasswordResetToken.create({
            email: normalizedEmail,
            tokenHash,
            expiresAt,
            usedAt: null
        });

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully",
            resetToken,
            expiresIn: RESET_TOKEN_EXPIRY_MS / 1000
        });
    } catch (error) {
        console.error("VERIFY FORGOT OTP ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to verify password reset OTP"
        });
    }
};

// ==========================================
// RESET PASSWORD
// ==========================================

const resetPassword = async (req, res) => {
    let claimedResetRecord = null;
    let passwordUpdated = false;

    try {
        const {
            email,
            resetToken,
            newPassword
        } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof resetToken !== "string" ||
            !/^[a-f0-9]{64}$/i.test(resetToken) ||
            typeof newPassword !== "string" ||
            newPassword.length < 6
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid email, reset token and password of at least 6 characters are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // ==========================================
        // ATOMICALLY CLAIM RESET TOKEN
        // Only one request can claim it.
        // ==========================================

        claimedResetRecord = await PasswordResetToken.findOneAndUpdate(
            {
                email: normalizedEmail,
                tokenHash,
                expiresAt: {
                    $gt: new Date()
                },
                usedAt: null
            },
            {
                $set: {
                    usedAt: new Date()
                }
            },
            {
                new: true
            }
        );

        if (!claimedResetRecord) {
            return res.status(401).json({
                success: false,
                message: "Invalid, expired or already used reset token"
            });
        }

        // ==========================================
        // UPDATE PASSWORD AND INVALIDATE OLD JWTs
        // ==========================================

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        const user = await User.findOneAndUpdate(
            {
                email: normalizedEmail
            },
            {
                $set: {
                    password: hashedPassword,
                    authProvider: "local"
                },
                $inc: {
                    tokenVersion: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            await PasswordResetToken.deleteOne({
                _id: claimedResetRecord._id
            });

            claimedResetRecord = null;

            return res.status(400).json({
                success: false,
                message: "Unable to reset password"
            });
        }

        passwordUpdated = true;

        // ==========================================
        // REMOVE USED RESET TOKEN
        // ==========================================

        await PasswordResetToken.deleteOne({
            _id: claimedResetRecord._id
        });

        claimedResetRecord = null;

        await PasswordResetToken.deleteMany({
            email: normalizedEmail
        });

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please login with your new password."
        });
    } catch (error) {
        console.error("RESET PASSWORD ERROR:", error);

        // Release a claimed token only when password update failed.
        if (claimedResetRecord && !passwordUpdated) {
            try {
                await PasswordResetToken.updateOne(
                    {
                        _id: claimedResetRecord._id
                    },
                    {
                        $set: {
                            usedAt: null
                        }
                    }
                );
            } catch (releaseError) {
                console.error(
                    "RESET TOKEN RELEASE ERROR:",
                    releaseError
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: "Failed to reset password"
        });
    }
};

// ==========================================
// UPDATE PROFILE
// ==========================================

const updateProfile = async (req, res) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({
                success: false,
                message: "Not authorized"
            });
        }

        const {
            name,
            phone,
            removeProfileImage
        } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name is required"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        user.name = name.trim();
        user.phone = typeof phone === "string"
            ? phone.trim()
            : "";

        if (req.file?.path) {
            user.profileImage = req.file.path;
        } else if (removeProfileImage === "true") {
            user.profileImage = "";
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: formatAuthUser(user)
        });
    } catch (error) {
        console.error("UPDATE PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update profile"
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    registerUser,
    loginUser,
    googleLogin,
    testEmail,
    sendEmailOTP,
    verifyEmailOtp,
    forgetPassword,
    verifyForgotOtp,
    resetPassword,
    updateProfile
};