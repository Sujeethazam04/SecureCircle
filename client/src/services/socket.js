
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  autoConnect: false,
  transports: ["polling", "websocket"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 10000,
  withCredentials: true,
});

// ==========================================
// CONNECT AUTHENTICATED SOCKET
// ==========================================
export const connectAuthenticatedSocket = (token) => {
  if (!token) {
    console.error("❌ SOCKET TOKEN MISSING");
    return;
  }

  const currentToken = socket.auth?.token;

  // Avoid reconnecting when the same token is already connected.
  if (socket.connected && currentToken === token) {
    return;
  }

  // Reconnect if the authenticated user/token has changed.
  if (socket.connected && currentToken !== token) {
    socket.disconnect();
  }

  socket.auth = { token };

  if (!socket.connected) {
    socket.connect();
  }
};

// ==========================================
// DISCONNECT SOCKET
// ==========================================
export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }

  socket.auth = {};
};

// ==========================================
// SOCKET EVENTS
// ==========================================
socket.on("connect", () => {
  console.log("🟢 AUTHENTICATED SOCKET CONNECTED:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("❌ SOCKET CONNECTION ERROR:", error.message);
});

socket.on("disconnect", (reason) => {
  console.log("🔴 SOCKET DISCONNECTED:", reason);
});

export default socket;
