
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

let io;

// ==========================================
// SOCKET CONFIGURATION
// ==========================================

const getAllowedOrigins = () => {
  const configuredOrigins = process.env.CLIENT_URL;

  if (!configuredOrigins) {
    return ["http://localhost:5173"];
  }

  return configuredOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

// ==========================================
// OBJECT ID VALIDATION
// ==========================================

const isValidUserId = (userId) => {
  if (!userId) {
    return false;
  }

  const id = userId.toString();

  return (
    /^[a-fA-F0-9]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
  );
};

// ==========================================
// INITIALIZE SOCKET.IO
// ==========================================

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // ==========================================
  // SOCKET JWT AUTHENTICATION
  // ==========================================

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token || typeof token !== "string") {
        return next(new Error("Authentication required"));
      }

      if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return next(
          new Error("Socket authentication unavailable")
        );
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET,
        {
          algorithms: ["HS256"],
        }
      );

      if (
        !decoded?.id ||
        !isValidUserId(decoded.id) ||
        !Number.isInteger(decoded.tokenVersion) ||
        decoded.tokenVersion < 0
      ) {
        return next(
          new Error("Unauthorized socket connection")
        );
      }

      const user = await User.findById(decoded.id).select(
        "_id role policeApprovalStatus tokenVersion"
      );

      if (!user) {
        return next(new Error("User not found"));
      }

      if (user.tokenVersion !== decoded.tokenVersion) {
        return next(
          new Error("Session expired. Please log in again.")
        );
      }

      socket.user = user;

      return next();
    } catch (error) {
      console.error(
        "Socket authentication failed:",
        error.message
      );

      return next(
        new Error("Unauthorized socket connection")
      );
    }
  });

  // ==========================================
  // AUTHENTICATED CONNECTION
  // ==========================================

  io.on("connection", (socket) => {
    const user = socket.user;
    const userId = user._id.toString();

    console.log(
      "Authenticated socket connected:",
      socket.id
    );

    // Every authenticated user joins their own room.
    socket.join(`user_${userId}`);

    // Only approved police officers join their police room.
    if (
      user.role === "police" &&
      user.policeApprovalStatus === "Approved"
    ) {
      socket.join(`police_${userId}`);

      console.log("Approved police joined:", userId);
    }

    // Only admins join the admin room.
    if (user.role === "admin") {
      socket.join("admins");
    }

    socket.on("disconnect", (reason) => {
      console.log(
        "Socket disconnected:",
        socket.id,
        reason
      );
    });
  });

  return io;
};

// ==========================================
// SEND SOS ALERT TO ONE ASSIGNED POLICE OFFICER
// ==========================================

const sendPoliceAlertToUser = (userId, alert) => {
  if (!io) {
    console.log("Socket.io not initialized");
    return;
  }

  if (!isValidUserId(userId)) {
    console.log("Invalid assigned police ID");
    return;
  }

  io.to(`police_${userId.toString()}`).emit(
    "newPoliceAlert",
    alert
  );
};

// ==========================================
// SEND SOS ALERT TO ALL ADMINS
// ==========================================

const sendAdminPoliceAlert = (alert) => {
  if (!io) {
    console.log("Socket.io not initialized");
    return;
  }

  io.to("admins").emit("newAdminPoliceAlert", alert);
};

// ==========================================
// BACKWARD-COMPATIBLE ALERT FUNCTION
// ==========================================

const sendPoliceAlert = (alert) => {
  sendAdminPoliceAlert(alert);
};

// ==========================================
// SEND USER NOTIFICATION
// ==========================================

const sendNotification = (userId, notification) => {
  if (!io) {
    console.log("Socket.io not initialized");
    return;
  }

  if (!isValidUserId(userId)) {
    console.log("Invalid user ID for notification");
    return;
  }

  io.to(`user_${userId.toString()}`).emit(
    "newNotification",
    notification
  );
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  initSocket,
  sendPoliceAlert,
  sendPoliceAlertToUser,
  sendAdminPoliceAlert,
  sendNotification,
};
