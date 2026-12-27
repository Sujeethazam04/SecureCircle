
const PoliceProfile = require("../models/PoliceProfile");
const Location = require("../models/Location");

// ==========================================
// CONSTANTS
// ==========================================

const LOCATION_FRESHNESS_MS = 2 * 60 * 1000;
const MAX_LOCATION_ACCURACY = 100000;

// ==========================================
// VERIFY APPROVED POLICE OFFICER
// ==========================================

const verifyApprovedPolice = (req, res) => {
    if (
        !req.user ||
        typeof req.user !== "object" ||
        !req.user._id
    ) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });

        return false;
    }

    if (req.user.role !== "police") {
        res.status(403).json({
            success: false,
            message: "Only police officers can access duty management"
        });

        return false;
    }

    if (req.user.policeApprovalStatus !== "Approved") {
        res.status(403).json({
            success: false,
            message: "Your police account is not approved"
        });

        return false;
    }

    return true;
};

// ==========================================
// VALIDATE REQUEST BODY
// ==========================================

const validateLocationBody = (body) => {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        return {
            valid: false,
            message: "Invalid request body"
        };
    }

    const allowedFields = [
        "latitude",
        "longitude",
        "accuracy"
    ];

    const hasUnexpectedFields = Object.keys(body).some(
        (field) => !allowedFields.includes(field)
    );

    if (hasUnexpectedFields) {
        return {
            valid: false,
            message: "Request contains unsupported fields"
        };
    }

    const { latitude, longitude, accuracy } = body;

    if (
        latitude === undefined ||
        longitude === undefined ||
        latitude === null ||
        longitude === null ||
        latitude === "" ||
        longitude === ""
    ) {
        return {
            valid: false,
            message: "Valid GPS coordinates are required"
        };
    }

    if (
        typeof latitude !== "number" &&
        typeof latitude !== "string"
    ) {
        return {
            valid: false,
            message: "Invalid GPS coordinates"
        };
    }

    if (
        typeof longitude !== "number" &&
        typeof longitude !== "string"
    ) {
        return {
            valid: false,
            message: "Invalid GPS coordinates"
        };
    }

    if (
        typeof latitude === "string" &&
        !latitude.trim()
    ) {
        return {
            valid: false,
            message: "Invalid GPS coordinates"
        };
    }

    if (
        typeof longitude === "string" &&
        !longitude.trim()
    ) {
        return {
            valid: false,
            message: "Invalid GPS coordinates"
        };
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
    ) {
        return {
            valid: false,
            message: "Invalid GPS coordinates"
        };
    }

    let parsedAccuracy = null;

    if (
        accuracy !== undefined &&
        accuracy !== null &&
        accuracy !== ""
    ) {
        if (
            typeof accuracy !== "number" &&
            typeof accuracy !== "string"
        ) {
            return {
                valid: false,
                message: "Invalid location accuracy"
            };
        }

        if (
            typeof accuracy === "string" &&
            !accuracy.trim()
        ) {
            return {
                valid: false,
                message: "Invalid location accuracy"
            };
        }

        parsedAccuracy = Number(accuracy);

        if (
            !Number.isFinite(parsedAccuracy) ||
            parsedAccuracy < 0 ||
            parsedAccuracy > MAX_LOCATION_ACCURACY
        ) {
            return {
                valid: false,
                message: "Location accuracy must be between 0 and 100000"
            };
        }
    }

    return {
        valid: true,
        coordinates: {
            latitude: lat,
            longitude: lng,
            accuracy: parsedAccuracy
        }
    };
};

// ==========================================
// SAVE POLICE LOCATION
// ==========================================

const savePoliceLocation = async (userId, coordinates) => {
    return Location.findOneAndUpdate(
        {
            user: userId
        },
        {
            $set: {
                latitude: coordinates.latitude,
                longitude: coordinates.longitude,
                accuracy: coordinates.accuracy
            },
            $setOnInsert: {
                user: userId
            }
        },
        {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true
        }
    );
};

// ==========================================
// START DUTY
// POST /api/police/duty/start
// ==========================================

const startDuty = async (req, res) => {
    try {
        if (!verifyApprovedPolice(req, res)) {
            return;
        }

        const validation = validateLocationBody(req.body);

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                message: validation.message
            });
        }

        const profile = await PoliceProfile.findOne({
            user: req.user._id
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Please create your police profile first"
            });
        }

        const location = await savePoliceLocation(
            req.user._id,
            validation.coordinates
        );

        profile.isAvailable = true;
        await profile.save();

        return res.status(200).json({
            success: true,
            message: "Duty started successfully",
            isAvailable: true,
            profile,
            location
        });
    } catch (error) {
        console.error("START DUTY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to start duty"
        });
    }
};

// ==========================================
// STOP DUTY
// POST /api/police/duty/stop
// ==========================================

const stopDuty = async (req, res) => {
    try {
        if (!verifyApprovedPolice(req, res)) {
            return;
        }

        const profile = await PoliceProfile.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $set: {
                    isAvailable: false
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Police profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Duty stopped successfully",
            isAvailable: false
        });
    } catch (error) {
        console.error("STOP DUTY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to stop duty"
        });
    }
};

// ==========================================
// UPDATE POLICE LIVE LOCATION
// PUT /api/police/location
// ==========================================

const updatePoliceLocation = async (req, res) => {
    try {
        if (!verifyApprovedPolice(req, res)) {
            return;
        }

        const validation = validateLocationBody(req.body);

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                message: validation.message
            });
        }

        const profile = await PoliceProfile.findOne({
            user: req.user._id
        }).select("_id isAvailable");

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Police profile not found"
            });
        }

        if (!profile.isAvailable) {
            return res.status(403).json({
                success: false,
                message: "Start your duty before sharing live location"
            });
        }

        const location = await savePoliceLocation(
            req.user._id,
            validation.coordinates
        );

        return res.status(200).json({
            success: true,
            message: "Police live location updated",
            location
        });
    } catch (error) {
        console.error("UPDATE POLICE LOCATION ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update police location"
        });
    }
};

// ==========================================
// GET DUTY STATUS
// GET /api/police/duty/status
// ==========================================

const getDutyStatus = async (req, res) => {
    try {
        if (!verifyApprovedPolice(req, res)) {
            return;
        }

        const profile = await PoliceProfile.findOne({
            user: req.user._id
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Police profile not found"
            });
        }

        const location = await Location.findOne({
            user: req.user._id
        }).lean();

        // ==========================================
        // VALIDATE LOCATION TIMESTAMP
        // ==========================================

        const lastLocationAt = location?.updatedAt
            ? new Date(location.updatedAt)
            : null;

        const timestampMs = lastLocationAt
            ? lastLocationAt.getTime()
            : NaN;

        const now = Date.now();

        const validTimestamp =
            Number.isFinite(timestampMs) &&
            timestampMs <= now;

        const locationAge = validTimestamp
            ? now - timestampMs
            : null;

        const locationIsFresh =
            locationAge !== null &&
            locationAge <= LOCATION_FRESHNESS_MS;

        // ==========================================
        // VALIDATE LOCATION COORDINATES
        // ==========================================

        const hasValidCoordinates =
            location !== null &&
            location !== undefined &&
            typeof location.latitude === "number" &&
            typeof location.longitude === "number" &&
            Number.isFinite(location.latitude) &&
            Number.isFinite(location.longitude) &&
            location.latitude >= -90 &&
            location.latitude <= 90 &&
            location.longitude >= -180 &&
            location.longitude <= 180;

        const hasTrustedLocation =
            hasValidCoordinates &&
            validTimestamp &&
            locationIsFresh;

        // ==========================================
        // PREPARE SAFE LOCATION RESPONSE
        // ==========================================

        let safeLocation = null;

        if (location) {
            safeLocation = {
                _id: location._id,
                user: location.user,
                latitude: hasTrustedLocation
                    ? location.latitude
                    : null,
                longitude: hasTrustedLocation
                    ? location.longitude
                    : null,
                accuracy: hasTrustedLocation
                    ? location.accuracy ?? null
                    : null,
                createdAt: location.createdAt,
                updatedAt: location.updatedAt,
                isFresh: hasTrustedLocation
            };
        }

        return res.status(200).json({
            success: true,
            duty: {
                isAvailable: profile.isAvailable,
                locationIsFresh: hasTrustedLocation,
                lastLocationAt: validTimestamp
                    ? lastLocationAt
                    : null,
                locationAge
            },
            profile,
            location: safeLocation
        });
    } catch (error) {
        console.error("GET DUTY STATUS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch duty status"
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    startDuty,
    stopDuty,
    updatePoliceLocation,
    getDutyStatus
};
