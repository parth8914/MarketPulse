import { z } from "zod";
import { register, login, revokeSession, updatePassword } from "../services/auth.service.js";
import { env } from "../config/env.js";
import { httpError } from "../utils/httpError.js";\nimport { disconnectSessionSockets, disconnectUserSockets } from "../realtime/socket.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).refine(v => Buffer.byteLength(v, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes")
}).strict();
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
}).strict();
const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).refine(v => Buffer.byteLength(v, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes")
}).strict();

function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) throw httpError(400, result.error.issues.map((i) => i.message).join(", "));
  return result.data;
}
function cookieOptions() {
  return { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: env.JWT_TTL_SECONDS * 1000 };
}

export async function registerController(req, res) {
  const data = parse(registerSchema, req.body);
  const user = await register(data);
  res.status(201).json({ success: true, message: "Registration successful. You can now log in.", data: { user } });
}

export async function loginController(req, res) {
  const data = parse(loginSchema, req.body);
  const result = await login(data);
  res.cookie(env.AUTH_COOKIE_NAME, result.token, cookieOptions());
  res.status(200).json({
    success: true,
    data: { user: result.user, csrfToken: result.csrfToken, expiresAt: result.expiresAt }
  });
}

export async function logoutController(req, res) {
  await revokeSession(req.auth.jti);\n  disconnectSessionSockets(req.auth.jti);
  res.clearCookie(env.AUTH_COOKIE_NAME, { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  res.status(200).json({ success: true, message: "Logged out successfully" });
}

export async function meController(req, res) {
  res.json({ success: true, data: { user: req.user.toSafeJSON(), csrfToken: req.auth.csrfToken } });
}

export async function updateProfileController(req, res) {
  const schema = z.object({ name: z.string().trim().min(2).max(80) }).strict();
  const { name } = parse(schema, req.body);
  req.user.name = name;
  await req.user.save();
  res.json({ success: true, data: { user: req.user.toSafeJSON() } });
}

export async function changePasswordController(req, res) {
  const { currentPassword, newPassword } = parse(passwordSchema, req.body);
  if (currentPassword === newPassword) throw httpError(400, "New password must be different");
  await updatePassword(req.user, currentPassword, newPassword);\n  disconnectUserSockets(req.user._id);
  res.clearCookie(env.AUTH_COOKIE_NAME, { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  res.json({ success: true, message: "Password changed. Please log in again on all devices." });
}
