const express = require("express");

const router = express.Router();

const profileUpload = require("../middleware/profileUpload");

const {
    registerUser,
    loginUser,
    googleLogin,
    testEmail,
    verifyEmailOtp,
    sendEmailOTP,
    forgetPassword,
    verifyForgotOtp,
    resetPassword,
    updateProfile
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const {
    authLimiter,
    otpSendLimiter,
    otpVerifyLimiter,
    passwordResetLimiter
} = require("../middleware/authRateLimit");

// ==========================================
// GET LOGGED-IN USER
// ==========================================

router.get(
    "/me",
    protect,
    (req, res) => {
        const user = req.user;

        return res.status(200).json({
            success: true,
            user: {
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
            }
        });
    }
);

// ==========================================
// UPDATE PROFILE
// ==========================================

router.put(
    "/profile",
    protect,
    profileUpload.single("profileImage"),
    updateProfile
);

// ==========================================
// REGISTER
// ==========================================

router.post(
    "/register",
    authLimiter,
    registerUser
);

// ==========================================
// LOGIN
// ==========================================

router.post(
    "/login",
    authLimiter,
    loginUser
);

// ==========================================
// GOOGLE LOGIN
// ==========================================

router.post(
    "/google-login",
    authLimiter,
    googleLogin
);

// ==========================================
// EMAIL OTP
// ==========================================

router.post(
    "/send-email-otp",
    otpSendLimiter,
    sendEmailOTP
);

router.post(
    "/verify-email-otp",
    otpVerifyLimiter,
    verifyEmailOtp
);

// ==========================================
// FORGOT PASSWORD
// ==========================================

router.post(
    "/forgot-password",
    passwordResetLimiter,
    forgetPassword
);

router.post(
    "/verify-forgot-otp",
    otpVerifyLimiter,
    verifyForgotOtp
);

router.post(
    "/reset-password",
    passwordResetLimiter,
    resetPassword
);

// ==========================================
// TEST EMAIL
// DEVELOPMENT ONLY
// ==========================================

if (process.env.NODE_ENV === "development") {
    router.get(
        "/test-email",
        authLimiter,
        testEmail
    );
}

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;