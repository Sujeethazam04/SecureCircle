
const mongoose = require("mongoose");

const PoliceAlert = require("../models/PoliceAlert");
const Sos = require("../models/Sos");
const User = require("../models/User");
const createNotification = require("../utils/createNotification");

// ==========================================
// TRANSACTION OPTIONS
// ==========================================

const TRANSACTION_OPTIONS = {
    readPreference: "primary",
    readConcern: {
        level: "snapshot"
    },
    writeConcern: {
        w: "majority"
    }
};

// ==========================================
// TRANSACTION ABORT ERROR
// ==========================================

class TransactionAbortError extends Error {
    constructor(statusCode, message) {
        super(message);

        this.name = "TransactionAbortError";
        this.statusCode = statusCode;
    }
}

// ==========================================
// OBJECT ID VALIDATION
// ==========================================

const isValidObjectId = (id) => {
    if (!id) {
        return false;
    }

    const value = id.toString();

    return (
        /^[0-9a-fA-F]{24}$/.test(value) &&
        mongoose.Types.ObjectId.isValid(value)
    );
};

// ==========================================
// GET AUTHENTICATED USER ID
// ==========================================

const getAuthenticatedUserId = (req) => {
    const userId = req.user?._id || req.user?.id;

    if (!isValidObjectId(userId)) {
        return null;
    }

    return userId;
};

// ==========================================
// VERIFY APPROVED POLICE
// ==========================================

const verifyApprovedPolice = async (
    userId,
    session = null
) => {
    let query = User.findOne({
        _id: userId,
        role: "police",
        policeApprovalStatus: "Approved"
    }).select("_id");

    if (session) {
        query = query.session(session);
    }

    const police = await query;

    return Boolean(police);
};

// ==========================================
// VALID STATUS TRANSITIONS
// ==========================================

const allowedTransitions = {
    pending: ["accepted", "rejected"],
    accepted: ["resolved", "rejected"],
    resolved: [],
    rejected: [],
    cancelled: []
};

// ==========================================
// SAFE NOTIFICATION
// ==========================================

const notifySafely = async (
    userId,
    title,
    message,
    type,
    referenceId,
    referenceType
) => {
    try {
        if (!userId) {
            return;
        }

        await createNotification(
            userId,
            title,
            message,
            type,
            referenceId,
            referenceType
        );
    } catch (error) {
        console.error(
            "POLICE ALERT NOTIFICATION ERROR:",
            error.message
        );
    }
};

// ==========================================
// GET POLICE ALERTS
// ADMIN: ALL ALERTS
// POLICE: ONLY ASSIGNED ALERTS
// ==========================================

const getPoliceAlerts = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);
        const role = req.user?.role;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (role !== "police" && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const query = {};

        if (role === "police") {
            const isApproved = await verifyApprovedPolice(
                userId
            );

            if (!isApproved) {
                return res.status(403).json({
                    success: false,
                    message: "Your police account is not approved"
                });
            }

            query.assignedPolice = userId;
        }

        const alerts = await PoliceAlert.find(query)
            .populate("user", "name email phone")
            .populate("sos")
            .populate("assignedPolice", "name email")
            .sort({
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: alerts.length,
            alerts
        });
    } catch (error) {
        console.error(
            "GET POLICE ALERTS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police alerts"
        });
    }
};

// ==========================================
// GET SINGLE POLICE ALERT
// ADMIN: ANY ALERT
// POLICE: ONLY ASSIGNED ALERT
// ==========================================

const getPoliceAlertById = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);
        const role = req.user?.role;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (role !== "police" && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid police alert ID"
            });
        }

        const query = {
            _id: req.params.id
        };

        if (role === "police") {
            const isApproved = await verifyApprovedPolice(
                userId
            );

            if (!isApproved) {
                return res.status(403).json({
                    success: false,
                    message: "Your police account is not approved"
                });
            }

            query.assignedPolice = userId;
        }

        const alert = await PoliceAlert.findOne(query)
            .populate("user", "name email phone")
            .populate("sos")
            .populate("assignedPolice", "name email");

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: "Police alert not found or not assigned to you"
            });
        }

        return res.status(200).json({
            success: true,
            alert
        });
    } catch (error) {
        console.error(
            "GET SINGLE POLICE ALERT ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch police alert"
        });
    }
};

// ==========================================
// UPDATE POLICE ALERT STATUS
// TRANSACTIONAL SOS SYNCHRONIZATION
// ==========================================

const updatePoliceStatus = async (req, res) => {
    let session;

    try {
        const userId = getAuthenticatedUserId(req);
        const role = req.user?.role;
        const { status } = req.body;
        const alertId = req.params.id;

        // --------------------------------------
        // VERIFY AUTHENTICATION
        // --------------------------------------

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        // --------------------------------------
        // VERIFY ROLE
        // --------------------------------------

        if (role !== "police" && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        // --------------------------------------
        // VALIDATE ALERT ID
        // --------------------------------------

        if (!isValidObjectId(alertId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid police alert ID"
            });
        }

        // --------------------------------------
        // VALIDATE REQUESTED STATUS
        // --------------------------------------

        const allowedStatus = [
            "pending",
            "accepted",
            "resolved",
            "rejected"
        ];

        if (
            typeof status !== "string" ||
            !allowedStatus.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            });
        }

        // --------------------------------------
        // VERIFY POLICE APPROVAL
        // --------------------------------------

        if (role === "police") {
            const isApproved = await verifyApprovedPolice(
                userId
            );

            if (!isApproved) {
                return res.status(403).json({
                    success: false,
                    message: "Your police account is not approved"
                });
            }
        }

        // --------------------------------------
        // PREPARE ROLE-RESTRICTED QUERY
        // --------------------------------------

        const alertQuery = {
            _id: alertId
        };

        if (role === "police") {
            alertQuery.assignedPolice = userId;
        }

        // --------------------------------------
        // TRANSACTION RESULT
        // --------------------------------------

        let updatedAlert = null;
        let previousStatus = null;
        let alreadyUpdated = false;

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            updatedAlert = null;
            previousStatus = null;
            alreadyUpdated = false;

            // ----------------------------------
            // RECHECK POLICE APPROVAL
            // ----------------------------------

            if (role === "police") {
                const isStillApproved =
                    await verifyApprovedPolice(
                        userId,
                        session
                    );

                if (!isStillApproved) {
                    throw new TransactionAbortError(
                        403,
                        "Your police account is not approved"
                    );
                }
            }

            // ----------------------------------
            // FIND ALERT INSIDE TRANSACTION
            // ----------------------------------

            const existingAlert = await PoliceAlert.findOne(
                alertQuery
            ).session(session);

            if (!existingAlert) {
                throw new TransactionAbortError(
                    404,
                    "Police alert not found or not assigned to you"
                );
            }

            previousStatus = existingAlert.status;

            // ----------------------------------
            // CHECK SAME STATUS
            // ----------------------------------

            if (previousStatus === status) {
                alreadyUpdated = true;
                updatedAlert = existingAlert;

                return;
            }

            // ----------------------------------
            // VALIDATE STATUS TRANSITION
            // ----------------------------------

            const nextStatuses =
                allowedTransitions[previousStatus] || [];

            if (!nextStatuses.includes(status)) {
                throw new TransactionAbortError(
                    409,
                    `Cannot change alert status from ${previousStatus} to ${status}`
                );
            }

            // ----------------------------------
            // VERIFY LINKED SOS REFERENCES
            // ----------------------------------

            if (
                !existingAlert.sos ||
                !existingAlert.user
            ) {
                throw new TransactionAbortError(
                    409,
                    "Police alert has an invalid SOS or user reference"
                );
            }

            // ----------------------------------
            // VERIFY LINKED SOS IS ACTIVE
            // ----------------------------------

            const linkedSOS = await Sos.findOne({
                _id: existingAlert.sos,
                user: existingAlert.user,
                status: "active"
            }).session(session);

            if (!linkedSOS) {
                throw new TransactionAbortError(
                    409,
                    "Linked SOS is missing or no longer active. This alert cannot be updated."
                );
            }

            // ----------------------------------
            // RESOLVE LINKED SOS
            // ONLY WHEN ALERT IS RESOLVED
            // ----------------------------------

            if (status === "resolved") {
                const resolvedSOS =
                    await Sos.findOneAndUpdate(
                        {
                            _id: linkedSOS._id,
                            user: existingAlert.user,
                            status: "active"
                        },
                        {
                            $set: {
                                status: "resolved",
                                closedAt: new Date()
                            }
                        },
                        {
                            session,
                            returnDocument: "after",
                            runValidators: true
                        }
                    );

                if (!resolvedSOS) {
                    throw new TransactionAbortError(
                        409,
                        "Linked SOS could not be resolved. Please refresh and try again."
                    );
                }
            }

            // ----------------------------------
            // UPDATE POLICE ALERT
            // ----------------------------------

            const updated = await PoliceAlert.findOneAndUpdate(
                {
                    _id: existingAlert._id,
                    user: existingAlert.user,
                    sos: existingAlert.sos,
                    status: previousStatus,
                    ...(role === "police"
                        ? {
                            assignedPolice: userId
                        }
                        : {})
                },
                {
                    $set: {
                        status
                    }
                },
                {
                    session,
                    returnDocument: "after",
                    runValidators: true
                }
            );

            if (!updated) {
                throw new TransactionAbortError(
                    409,
                    "Alert status or assignment changed during this request. Please refresh."
                );
            }

            updatedAlert = updated;
        }, TRANSACTION_OPTIONS);

        // --------------------------------------
        // HANDLE IDEMPOTENT REQUEST
        // --------------------------------------

        if (alreadyUpdated) {
            return res.status(200).json({
                success: true,
                message: "Alert already has this status",
                alert: updatedAlert
            });
        }

        // --------------------------------------
        // VERIFY TRANSACTION RESULT
        // --------------------------------------

        if (!updatedAlert) {
            return res.status(409).json({
                success: false,
                message: "Police alert could not be updated"
            });
        }

        // --------------------------------------
        // GET ACTOR DETAILS
        // --------------------------------------

        const actor = await User.findById(userId)
            .select("name email role")
            .lean()
            .catch((actorError) => {
                console.error(
                    "POLICE ALERT ACTOR LOOKUP ERROR:",
                    actorError
                );

                return null;
            });

        const actorName =
            actor?.name ||
            actor?.email ||
            (role === "admin"
                ? "Administrator"
                : "Police Officer");

        const actorRole =
            role === "admin"
                ? "Admin"
                : "Police Officer";

        // --------------------------------------
        // PREPARE STATUS LABELS
        // --------------------------------------

        const statusLabel = {
            accepted: "Accepted",
            resolved: "Resolved",
            rejected: "Rejected",
            pending: "Pending"
        };

        const readablePreviousStatus =
            statusLabel[previousStatus] || previousStatus;

        const readableNewStatus =
            statusLabel[status] || status;

        const notificationMessage =
            `Your emergency SOS alert status has changed from ` +
            `${readablePreviousStatus} to ${readableNewStatus}.`;

        // --------------------------------------
        // NOTIFY SOS USER
        // --------------------------------------

        await notifySafely(
            updatedAlert.user,
            `SOS ${readableNewStatus}`,
            notificationMessage,
            "SOS",
            updatedAlert._id,
            "POLICE_ALERT"
        );

        // --------------------------------------
        // NOTIFY ALL ADMINS
        // --------------------------------------

        try {
            const admins = await User.find({
                role: "admin"
            })
                .select("_id name email")
                .lean();

            const adminResults = await Promise.allSettled(
                admins.map((admin) =>
                    createNotification(
                        admin._id,
                        `SOS ${readableNewStatus}`,
                        `SOS alert ${updatedAlert._id} status changed from ` +
                            `${readablePreviousStatus} to ${readableNewStatus} ` +
                            `by ${actorRole} ${actorName}.`,
                        "SOS",
                        updatedAlert._id,
                        "POLICE_ALERT"
                    )
                )
            );

            adminResults.forEach((result, index) => {
                if (result.status === "rejected") {
                    console.error(
                        "SOS ADMIN NOTIFICATION ERROR:",
                        admins[index].email || admins[index]._id,
                        result.reason
                    );
                }
            });
        } catch (adminError) {
            console.error(
                "SOS ADMIN NOTIFICATION PROCESS ERROR:",
                adminError
            );
        }

        // --------------------------------------
        // SUCCESS RESPONSE
        // --------------------------------------

        return res.status(200).json({
            success: true,
            message:
                `SOS alert ${readableNewStatus.toLowerCase()} successfully`,
            alert: updatedAlert
        });
    } catch (error) {
        // --------------------------------------
        // HANDLE TRANSACTION ABORT
        // --------------------------------------

        if (error instanceof TransactionAbortError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        console.error(
            "UPDATE POLICE STATUS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update police alert status"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getPoliceAlerts,
    getPoliceAlertById,
    updatePoliceStatus
};
