const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ==========================================
// OBJECT ID VALIDATION
// ==========================================

const isValidUserId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id)
    );
};

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const protect = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (
            typeof authorization !== "string" ||
            !/^Bearer\s+/i.test(authorization)
        ) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, no token"
            });
        }

        const token = authorization.replace(/^Bearer\s+/i, "").trim();

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, no token"
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured"
            });
        }

        // ==========================================
        // VERIFY JWT
        // ==========================================

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        if (
            !decoded ||
            !isValidUserId(decoded.id) ||
            !Number.isSafeInteger(decoded.tokenVersion) ||
            decoded.tokenVersion < 0
        ) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, invalid token"
            });
        }

        // ==========================================
        // FETCH CURRENT USER
        // ==========================================

        const user = await User.findById(decoded.id).select(
            "-password -otp -otpExpiry"
        );

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, user not found"
            });
        }

        // ==========================================
        // TOKEN VERSION VALIDATION
        // ==========================================

        const currentTokenVersion = Number(user.tokenVersion || 0);

        if (decoded.tokenVersion !== currentTokenVersion) {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again."
            });
        }

        // ==========================================
        // ATTACH AUTHENTICATED USER
        // ==========================================

        req.user = user;

        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token expired, please login again"
            });
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, token failed"
            });
        }

        console.error("AUTH MIDDLEWARE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
};

module.exports = protect;