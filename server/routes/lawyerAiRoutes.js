const express = require("express");

const router = express.Router();

const {
    analyzeLawyerCase
} = require("../controllers/lawyerAiController");

const authMiddleware = require(
    "../middleware/authMiddleware"
);

const {
    isLawyer
} = require("../middleware/roleMiddleware");

const {
    aiAnalysisLimiter
} = require("../middleware/authRateLimit");

// ==========================================
// GENERATE AI CASE ANALYSIS
// ==========================================

router.post(
    "/cases/:id/analyze",
    authMiddleware,
    isLawyer,
    aiAnalysisLimiter,
    analyzeLawyerCase
);

module.exports = router;