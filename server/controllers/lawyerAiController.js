
const mongoose = require("mongoose");

const Complaint = require("../models/Complaint");
const ComplaintHistory = require("../models/ComplaintHistory");

const generateCaseAnalysis = require(
    "../utils/aiCaseAnalysis"
);

// ==========================================
// VALIDATION
// ==========================================

const isValidObjectId = (id) => (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
);

// ==========================================
// ANALYZE ASSIGNED LAWYER CASE
// ==========================================

const analyzeLawyerCase = async (req, res) => {
    try {
        const lawyerId = req.user?._id;
        const { id } = req.params;

        if (!lawyerId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid case ID"
            });
        }

        // ==========================================
        // FIND ONLY THE ASSIGNED CASE
        // ==========================================

        const complaint = await Complaint.findOne({
            _id: id,
            assignedLawyer: lawyerId
        })
            .select(
                "title description category priority status evidence investigationNotes"
            )
            .lean();

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Assigned case not found"
            });
        }

        // ==========================================
        // GET LIMITED CASE HISTORY
        // ==========================================

        let history = [];

        try {
            history = await ComplaintHistory.find({
                complaint: complaint._id
            })
                .select("action description createdAt")
                .sort({ createdAt: 1 })
                .limit(30)
                .lean();
        } catch (historyError) {
            console.error(
                "LAWYER CASE HISTORY FETCH ERROR:",
                historyError.message
            );
        }

        // ==========================================
        // PREPARE AI DATA
        // ==========================================

        const caseData = {
            title: complaint.title,
            description: complaint.description,
            category: complaint.category,
            priority: complaint.priority,
            status: complaint.status,
            evidence: complaint.evidence || [],
            investigationNotes: complaint.investigationNotes || [],
            history
        };

        // ==========================================
        // GENERATE ANALYSIS
        // ==========================================

        let analysis;

        try {
            analysis = await generateCaseAnalysis(caseData);
        } catch (aiError) {
            console.error(
                "LAWYER AI ANALYSIS SERVICE ERROR:",
                aiError.message
            );

            return res.status(502).json({
                success: false,
                message: "AI case analysis is temporarily unavailable"
            });
        }

        // ==========================================
        // RESPONSE
        // ==========================================

        return res.status(200).json({
            success: true,
            message: "AI case analysis generated successfully",
            analysis,
            disclaimer:
                "This AI analysis is preliminary and must be reviewed and approved by the assigned lawyer before being communicated to the user."
        });
    } catch (error) {
        console.error(
            "LAWYER AI ANALYSIS ERROR:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to generate AI case analysis"
        });
    }
};

module.exports = {
    analyzeLawyerCase
};
