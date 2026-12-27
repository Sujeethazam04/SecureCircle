
const mongoose = require("mongoose");

// ==========================================
// DATABASE CONNECTION
// ==========================================

const LOCAL_MONGO_URI =
    "mongodb://127.0.0.1:27017/securecircle?replicaSet=rs0";

// ==========================================
// CONNECTION OPTIONS
// ==========================================

const CONNECTION_OPTIONS = {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
};

// ==========================================
// CONNECT DATABASE
// ==========================================

const connectDB = async () => {
    try {
        const isProduction =
            process.env.NODE_ENV === "production";

        const mongoURI =
            process.env.MONGO_URI ||
            (!isProduction ? LOCAL_MONGO_URI : null);

        if (!mongoURI) {
            throw new Error(
                "MONGO_URI is missing in production environment"
            );
        }

        await mongoose.connect(
            mongoURI,
            CONNECTION_OPTIONS
        );

        console.log(
            `MongoDB connected successfully: ${
                isProduction ? "Atlas/Production" : "Development"
            }`
        );

    } catch (error) {
        console.error(
            "MongoDB connection failed:",
            error.message
        );

        process.exit(1);
    }
};

module.exports = connectDB;
