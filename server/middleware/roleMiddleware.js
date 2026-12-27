
const sendAuthorizationError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        message
    });
};

// ==========================================
// AUTHENTICATED USER VALIDATION
// ==========================================

const validateAuthenticatedUser = (req, res) => {
    if (
        !req.user ||
        typeof req.user !== "object" ||
        !req.user._id
    ) {
        sendAuthorizationError(
            res,
            401,
            "Authentication required"
        );

        return false;
    }

    if (
        typeof req.user.role !== "string" ||
        !req.user.role.trim()
    ) {
        sendAuthorizationError(
            res,
            403,
            "Invalid account role"
        );

        return false;
    }

    return true;
};

// ==========================================
// ROLE VALIDATION
// ==========================================

const requireRole = (allowedRoles, errorMessage) => {
    return (req, res, next) => {
        if (!validateAuthenticatedUser(req, res)) {
            return;
        }

        if (!allowedRoles.includes(req.user.role)) {
            return sendAuthorizationError(
                res,
                403,
                errorMessage
            );
        }

        return next();
    };
};

// ==========================================
// ADMIN ONLY
// ==========================================

const isAdmin = requireRole(
    ["admin"],
    "Admin access required"
);

// ==========================================
// POLICE + ADMIN
// ==========================================

const isPolice = (req, res, next) => {
    if (!validateAuthenticatedUser(req, res)) {
        return;
    }

    if (req.user.role === "admin") {
        return next();
    }

    if (req.user.role !== "police") {
        return sendAuthorizationError(
            res,
            403,
            "Police access required"
        );
    }

    if (req.user.policeApprovalStatus !== "Approved") {
        return sendAuthorizationError(
            res,
            403,
            "Your police account is not approved yet."
        );
    }

    return next();
};

// ==========================================
// POLICE OR ADMIN
// ==========================================

const isPoliceOrAdmin = isPolice;

// ==========================================
// LAWYER ONLY
// ==========================================

const isLawyer = (req, res, next) => {
    if (!validateAuthenticatedUser(req, res)) {
        return;
    }

    if (req.user.role !== "lawyer") {
        return sendAuthorizationError(
            res,
            403,
            "Lawyer access required"
        );
    }

    if (req.user.lawyerApprovalStatus !== "Approved") {
        return sendAuthorizationError(
            res,
            403,
            "Your lawyer account is not approved yet."
        );
    }

    return next();
};

// ==========================================
// HOSPITAL ONLY
// ==========================================

const isHospital = requireRole(
    ["hospital"],
    "Hospital access required"
);

// ==========================================
// USER ONLY
// ==========================================

const isUser = requireRole(
    ["user"],
    "User account required"
);

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    isAdmin,
    isPolice,
    isPoliceOrAdmin,
    isLawyer,
    isHospital,
    isUser
};
