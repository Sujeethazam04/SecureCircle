
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");

const connectDB = require("./config/db");
const { initSocket } = require("./utils/socket");

// ==========================================
// ROUTES
// ==========================================

const statsRoutes = require("./routes/statsRoutes");
const authRoutes = require("./routes/authRoutes");
const sosRoutes = require("./routes/sosRoutes");
const locationRoutes = require("./routes/locationRoutes");
const complaintRoutes = require("./routes/complaintRoutes");
const emergencyContactRoutes = require("./routes/emergencyContactRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const adminRoutes = require("./routes/adminRoutes");

const lawyerAiRoutes = require("./routes/lawyerAiRoutes");
const lawyerProfileRoutes = require("./routes/lawyerProfileRoutes");
const lawyerCaseRoutes = require("./routes/lawyerCaseRoutes");

const policeRoutes = require("./routes/policeRoutes");
const policeAlertRoutes = require("./routes/policeAlertRoutes");
const investigationRoutes = require("./routes/investigationRoutes");

const hospitalRoutes = require("./routes/hospitalRoutes");
const hospitalTreatmentRoutes = require("./routes/hospitalTreatmentRoutes");
const hospitalReportRoutes = require("./routes/hospitalReportRoutes");

// ==========================================
// APP
// ==========================================

const app = express();

app.disable("x-powered-by");

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = (
    process.env.CLIENT_URL || "http://localhost:5173"
)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests without an Origin header.
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(
                new Error("Origin is not allowed by CORS")
            );
        },
        credentials: true,
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],
        allowedHeaders: [
            "Content-Type",
            "Authorization"
        ]
    })
);

// ==========================================
// REQUEST BODY LIMITS
// ==========================================

app.use(
    express.json({
        limit: "100kb"
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "100kb"
    })
);

// ==========================================
// AUTH ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// USER ROUTES
// ==========================================

app.use("/api/stats", statsRoutes);
app.use("/api/sos", sosRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/complaints", complaintRoutes);

app.use(
    "/api/emergency-contact",
    emergencyContactRoutes
);

app.use(
    "/api/notifications",
    notificationRoutes
);

// ==========================================
// ADMIN ROUTES
// ==========================================

app.use("/api/admin", adminRoutes);

// ==========================================
// LAWYER ROUTES
// ==========================================

app.use("/api/lawyer-ai", lawyerAiRoutes);
app.use("/api/lawyer-profile", lawyerProfileRoutes);
app.use("/api/lawyer-cases", lawyerCaseRoutes);

// ==========================================
// POLICE ROUTES
// ==========================================

app.use("/api/police", policeRoutes);
app.use("/api/police-alert", policeAlertRoutes);
app.use("/api/investigation", investigationRoutes);

// ==========================================
// HOSPITAL ROUTES
// ==========================================

app.use("/api/hospital", hospitalTreatmentRoutes);
app.use("/api/hospital", hospitalRoutes);
app.use("/api/hospital-report", hospitalReportRoutes);

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "SecureCircle Backend is Running!"
    });
});

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Requested API endpoint not found"
    });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    console.error("GLOBAL ERROR:", error.message);

    if (error.message === "Origin is not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Request origin is not allowed"
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request payload is too large"
        });
    }

    if (error instanceof SyntaxError && error.status === 400) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body"
        });
    }

    return res.status(error.status || 500).json({
        success: false,
        message:
            error.status && error.status < 500
                ? error.message
                : "Internal server error"
    });
});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        const server = http.createServer(app);

        // ==========================================
        // SOCKET.IO
        // ==========================================

        initSocket(server);

        // ==========================================
        // SERVER LISTEN
        // ==========================================

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error(
            "SERVER STARTUP ERROR:",
            error.message
        );

        process.exit(1);
    }
};

startServer();
