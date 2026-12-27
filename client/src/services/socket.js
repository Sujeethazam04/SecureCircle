
import { io } from "socket.io-client";

// ==========================================
// SOCKET SERVER URL
// ==========================================

const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// SOCKET INSTANCE
// ==========================================

const socket = io(SOCKET_URL, {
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
    console.error("SOCKET TOKEN MISSING");
    disconnectSocket();
    return;
  }

  const currentToken = socket.auth?.token;

  // Avoid reconnecting with the same authenticated token.
  if (socket.connected && currentToken === token) {
    return;
  }

  // Stop an existing connection attempt if the token changes.
  if (currentToken && currentToken !== token) {
    socket.disconnect();
  }

  // Set authentication before connecting.
  socket.auth = { token };

  if (!socket.connected) {
    socket.connect();
  }
};

// ==========================================
// DISCONNECT SOCKET
// ==========================================

export const disconnectSocket = () => {
  socket.disconnect();
  socket.auth = {};
};

// ==========================================
// SOCKET EVENTS
// ==========================================

socket.on("connect", () => {
  console.log(
    "SOCKET CONNECTED:",
    socket.id
  );
});

socket.on("connect_error", (error) => {
  console.error(
    "SOCKET CONNECTION ERROR:",
    error.message
  );
});

socket.on("disconnect", (reason) => {
  console.log(
    "SOCKET DISCONNECTED:",
    reason
  );
});

// ==========================================
// EXPORT SOCKET
// ==========================================

export default socket;
