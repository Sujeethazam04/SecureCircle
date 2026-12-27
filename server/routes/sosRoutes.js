
const express = require("express");

const router = express.Router();

const {
    createSos,
    getActiveSos,
    cancelSos,
    getSosHistory,
    deleteSos,
    getSosById,
} = require("../controllers/sosController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================================
// USER ROLE MIDDLEWARE
// ==========================================

const allowUserRole = (req, res, next) => {
    if (req.user?.role !== "user") {
        return res.status(403).json({
            success: false,
            message: "Access denied. User account required.",
        });
    }

    next();
};

// ==========================================
// CREATE SOS
// POST /api/sos/create
// ==========================================

router.post(
    "/create",
    authMiddleware,
    allowUserRole,
    createSos
);

// ==========================================
// GET ACTIVE SOS
// GET /api/sos/active
// ==========================================

router.get(
    "/active",
    authMiddleware,
    allowUserRole,
    getActiveSos
);

// ==========================================
// GET SOS HISTORY
// GET /api/sos/history
// ==========================================

router.get(
    "/history",
    authMiddleware,
    allowUserRole,
    getSosHistory
);

// ==========================================
// CANCEL SOS
// PUT /api/sos/cancel/:id
// ==========================================

router.put(
    "/cancel/:id",
    authMiddleware,
    allowUserRole,
    cancelSos
);

// ==========================================
// GET SOS BY ID
// GET /api/sos/:id
// ==========================================

router.get(
    "/:id",
    authMiddleware,
    allowUserRole,
    getSosById
);

// ==========================================
// DELETE SOS
// DELETE /api/sos/:id
// ==========================================

router.delete(
    "/:id",
    authMiddleware,
    allowUserRole,
    deleteSos
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
