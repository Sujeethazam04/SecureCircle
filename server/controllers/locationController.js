
const Location = require("../models/Location");

// ==========================================
// UPDATE LIVE LOCATION
// ==========================================

const updateLocation = async (req, res) => {
    try {
        const requestBody = req.body || {};

        const {
            latitude,
            longitude,
            accuracy
        } = requestBody;

        // ==========================================
        // VALIDATE REQUEST BODY
        // ==========================================

        if (
            typeof requestBody !== "object" ||
            Array.isArray(requestBody)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const allowedFields = [
            "latitude",
            "longitude",
            "accuracy"
        ];

        const unexpectedFields = Object.keys(requestBody).filter(
            (field) => !allowedFields.includes(field)
        );

        if (unexpectedFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Request contains unsupported fields"
            });
        }

        // ==========================================
        // VALIDATE REQUIRED COORDINATES
        // ==========================================

        if (
            latitude === undefined ||
            longitude === undefined ||
            latitude === null ||
            longitude === null ||
            latitude === "" ||
            longitude === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Latitude and longitude are required"
            });
        }

        // ==========================================
        // VALIDATE COORDINATE TYPES
        // ==========================================

        const validCoordinateType = (value) => {
            return (
                typeof value === "number" ||
                (
                    typeof value === "string" &&
                    value.trim() !== ""
                )
            );
        };

        if (
            !validCoordinateType(latitude) ||
            !validCoordinateType(longitude)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid location coordinates"
            });
        }

        // ==========================================
        // VALIDATE COORDINATE VALUES
        // ==========================================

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
            return res.status(400).json({
                success: false,
                message: "Invalid location coordinates"
            });
        }

        // ==========================================
        // VALIDATE ACCURACY
        // ==========================================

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
                return res.status(400).json({
                    success: false,
                    message: "Invalid location accuracy"
                });
            }

            if (
                typeof accuracy === "string" &&
                accuracy.trim() === ""
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid location accuracy"
                });
            }

            parsedAccuracy = Number(accuracy);

            if (
                !Number.isFinite(parsedAccuracy) ||
                parsedAccuracy < 0 ||
                parsedAccuracy > 100000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid location accuracy"
                });
            }
        }

        // ==========================================
        // VALIDATE AUTHENTICATED USER
        // ==========================================

        if (!req.user?._id) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        // ==========================================
        // UPDATE USER LOCATION
        // ==========================================

        const location = await Location.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $set: {
                    latitude: lat,
                    longitude: lng,
                    accuracy: parsedAccuracy
                },
                $setOnInsert: {
                    user: req.user._id
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        ).select(
            "_id user latitude longitude accuracy createdAt updatedAt"
        );

        return res.status(200).json({
            success: true,
            message: "Live location updated successfully",
            location
        });
    } catch (error) {
        console.error("UPDATE LOCATION ERROR:", error);

        // ==========================================
        // HANDLE DUPLICATE LOCATION RECORD
        // ==========================================

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Location update conflict. Please try again."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update live location"
        });
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    updateLocation
};
