import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import User from "../models/User.js";
import AuthSession from "../models/AuthSession.js";
import { env } from "../config/env.js";

let ioInstance = null;
const hashId = (value) => crypto.createHash("sha256").update(value).digest("hex");

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

export async function authenticateSocket(socket) {
  const token = readCookie(socket.handshake.headers.cookie, env.AUTH_COOKIE_NAME);
  if (!token) throw new Error("Authentication required");
  const claims = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"], issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE
  });
  if (!claims.sub || !claims.jti || !claims.exp) throw new Error("Invalid session token");
  const session = await AuthSession.findOne({
    user: claims.sub, jtiHash: hashId(claims.jti), expiresAt: { $gt: new Date() }
  }).lean();
  if (!session) throw new Error("Session expired or revoked");
  const user = await User.findOne({ _id: claims.sub, isActive: true }).select("_id role").lean();
  if (!user) throw new Error("Account is unavailable");
  return { user, jti: claims.jti, expiresAt: claims.exp * 1000 };
}

export function initializeSocketServer(httpServer, { allowedOrigins = [] } = {}) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true, methods: ["GET", "POST"] },
    maxHttpBufferSize: 64 * 1024,
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      callback(null, Boolean(origin && allowedOrigins.includes(origin)));
    }
  });
  io.use(async (socket, next) => {
    try {
      const session = await authenticateSocket(socket);
      socket.data.userId = String(session.user._id);
      socket.data.role = session.user.role;
      socket.data.jti = session.jti;
      socket.data.expiresAt = session.expiresAt;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    // Both rooms are derived from verified cookie claims; no client room-join event exists.
    socket.join(`user:${socket.data.userId}`);
    socket.join(`session:${socket.data.jti}`);
    const expiryTimer = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expiresAt - Date.now()));
    socket.once("disconnect", () => clearTimeout(expiryTimer));
  });
  ioInstance = io;
  return io;
}

export function disconnectSessionSockets(jti) {
  if (ioInstance && jti) ioInstance.in(`session:${jti}`).disconnectSockets(true);
}
export function disconnectUserSockets(userId) {
  if (ioInstance && userId) ioInstance.in(`user:${userId}`).disconnectSockets(true);
}
export function getSocketServer() { return ioInstance; }
export function closeSocketServer() {
  if (ioInstance) {
    ioInstance.disconnectSockets(true);
    ioInstance.engine.close();
    ioInstance = null;
  }
}
