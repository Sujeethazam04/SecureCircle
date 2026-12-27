const Sos = require("../models/Sos");
const Complaint = require("../models/Complaint");

// ==========================================
// GET PUBLIC HOME PAGE STATISTICS
// GET /api/stats/public
// ==========================================

const getPublicStats = async (req, res) => {
  try {
    const [sosRequests, complaints, resolvedCases] =
      await Promise.all([
        Sos.countDocuments({}),
        Complaint.countDocuments({}),
        Complaint.countDocuments({
          status: "Resolved",
        }),
      ]);

    return res.status(200).json({
      success: true,
      stats: {
        sosRequests,
        complaints,
        resolvedCases,
      },
    });
  } catch (error) {
    console.error("GET PUBLIC STATS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch public statistics",
    });
  }
};

module.exports = {
  getPublicStats,
};