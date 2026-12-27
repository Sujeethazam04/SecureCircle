const express = require("express");

const router = express.Router();

const {
    getPoliceAlerts,
    updatePoliceStatus,
    getPoliceAlertById
} = require("../controllers/policeAlertController");

const authMiddleware = require(
    "../middleware/authMiddleware"
);


// ==========================================
// GET ALL POLICE ALERTS
// ==========================================

router.get(
    "/",
    authMiddleware,
    getPoliceAlerts
);


// ==========================================
// GET SINGLE POLICE ALERT
// ==========================================

router.get(
    "/:id",
    authMiddleware,
    getPoliceAlertById
);


// ==========================================
// UPDATE ALERT STATUS
// ==========================================

router.put(
    "/:id",
    authMiddleware,
    updatePoliceStatus
);


module.exports = router;