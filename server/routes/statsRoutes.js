const express = require("express");

const router = express.Router();

const {
  getPublicStats,
} = require("../controllers/statsController");

// ==========================================
// PUBLIC STATISTICS
// GET /api/stats/public
// ==========================================

router.get("/public", getPublicStats);

module.exports = router;