
const express = require("express");

const router = express.Router();

const {
    addInvestigationNote,
    getInvestigationNotes
} = require("../controllers/investigationController");

const authMiddleware = require("../middleware/authMiddleware");

const {
    isPoliceOrAdmin
} = require("../middleware/roleMiddleware");

const upload = require("../middleware/upload");

// Add investigation note with optional evidence
router.post(
    "/",
    authMiddleware,
    isPoliceOrAdmin,
    upload.array("evidence", 10),
    addInvestigationNote
);

// Get investigation notes
router.get(
    "/:id",
    authMiddleware,
    isPoliceOrAdmin,
    getInvestigationNotes
);

module.exports = router;
