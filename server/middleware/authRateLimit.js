const {
    rateLimit,
    ipKeyGenerator
} = require("express-rate-limit");

// ==========================================
// COMMON RATE LIMIT CONFIGURATION
// ==========================================

const createRateLimiter = (
    windowMs,
    limit,
    message,
    additionalOptions = {}
) => {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message
        },
        ...additionalOptions
    });
};

// ==========================================
// LOGIN / REGISTER / GOOGLE LOGIN
// ==========================================

const authLimiter = createRateLimiter(
    15 * 60 * 1000,
    10,
    "Too many authentication attempts. Please try again after 15 minutes."
);

// ==========================================
// SEND EMAIL OTP
// ==========================================

const otpSendLimiter = createRateLimiter(
    15 * 60 * 1000,
    3,
    "Too many OTP requests. Please try again after 15 minutes."
);

// ==========================================
// VERIFY EMAIL OTP
// ==========================================

const otpVerifyLimiter = createRateLimiter(
    15 * 60 * 1000,
    5,
    "Too many OTP verification attempts. Please try again after 15 minutes."
);

// ==========================================
// PASSWORD RESET
// ==========================================

const passwordResetLimiter = createRateLimiter(
    15 * 60 * 1000,
    5,
    "Too many password reset attempts. Please try again after 15 minutes."
);

// ==========================================
// LAWYER AI ANALYSIS
// ==========================================

const aiAnalysisLimiter = createRateLimiter(
    15 * 60 * 1000,
    5,
    "AI analysis limit reached. Please try again after 15 minutes.",
    {
        keyGenerator: (req) => {
            if (req.user?._id) {
                return `lawyer:${req.user._id.toString()}`;
            }

            return ipKeyGenerator(req.ip);
        }
    }
);

// ==========================================
// EXPORT MIDDLEWARE
// ==========================================

module.exports = {
    authLimiter,
    otpSendLimiter,
    otpVerifyLimiter,
    passwordResetLimiter,
    aiAnalysisLimiter
};