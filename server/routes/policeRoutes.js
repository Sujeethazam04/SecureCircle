
const express = require("express");

const router = express.Router();

// ==========================================
// MODEL IMPORT
// ==========================================

const User = require("../models/User");

// ==========================================
// POLICE CONTROLLERS
// ==========================================

const {
    createPoliceProfile,
    getMyPoliceProfile,
    updatePoliceProfile,
    getAssignedComplaints,
    acceptComplaint,
    updatePoliceComplaintStatus,
    getAllPoliceOfficers,
    getPoliceOfficerById
} = require("../controllers/policeController");

const {
    startDuty,
    stopDuty,
    updatePoliceLocation,
    getDutyStatus
} = require("../controllers/policeDutyController");

// ==========================================
// MIDDLEWARE IMPORTS
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");

const {
    isPolice,
    isAdmin
} = require("../middleware/roleMiddleware");

// ==========================================
// APPROVED POLICE MIDDLEWARE
// ==========================================

const requireApprovedPolice = async (req, res, next) => {
    try {
        const police = await User.findOne({
            _id: req.user._id,
            role: "police",
            policeApprovalStatus: "Approved"
        }).select("_id");

        if (!police) {
            return res.status(403).json({
                success: false,
                message: "Your police account is not approved by admin."
            });
        }

        next();
    } catch (error) {
        console.error("POLICE APPROVAL CHECK ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify police account approval"
        });
    }
};

// ==========================================
// POLICE DUTY MANAGEMENT
// ==========================================

router.post(
    "/duty/start",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    startDuty
);

router.post(
    "/duty/stop",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    stopDuty
);

router.get(
    "/duty/status",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    getDutyStatus
);

router.put(
    "/location",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    updatePoliceLocation
);

// ==========================================
// POLICE PROFILE
// ==========================================

router.post(
    "/profile",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    createPoliceProfile
);

router.get(
    "/profile",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    getMyPoliceProfile
);

router.put(
    "/profile",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    updatePoliceProfile
);

// ==========================================
// POLICE COMPLAINTS
// ==========================================

router.get(
    "/complaints",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    getAssignedComplaints
);

router.put(
    "/complaints/:id/accept",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    acceptComplaint
);

router.put(
    "/complaints/:id/status",
    authMiddleware,
    isPolice,
    requireApprovedPolice,
    updatePoliceComplaintStatus
);

// ==========================================
// ADMIN - POLICE OFFICERS
// ==========================================

router.get(
    "/all",
    authMiddleware,
    isAdmin,
    getAllPoliceOfficers
);

router.get(
    "/officer/:id",
    authMiddleware,
    isAdmin,
    getPoliceOfficerById
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;
