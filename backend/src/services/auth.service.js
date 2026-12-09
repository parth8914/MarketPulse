import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuthSession from "../models/AuthSession.js";
import { env } from "../config/env.js";
import { httpError } from "../utils/httpError.js";

const hashId = (value) => crypto.createHash("sha256").update(value).digest("hex");
const safeUser = (user) => user.toSafeJSON();

export async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) throw httpError(409, "An account with this email already exists");
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  try {
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, role: "Sales Representative" });
    return safeUser(user);
  } catch (error) {
    if (error.code === 11000) throw httpError(409, "An account with this email already exists");
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw httpError(401, "Invalid email or password");
  }

  const jti = crypto.randomUUID();
  const csrfToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + env.JWT_TTL_SECONDS * 1000);
  await AuthSession.create({ user: user._id, jtiHash: hashId(jti), expiresAt });
  const token = jwt.sign(
    { csrf: csrfToken },
    env.JWT_SECRET,
    { algorithm: "HS256", subject: user._id.toString(), jwtid: jti, issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, expiresIn: env.JWT_TTL_SECONDS }
  );
  return { token, csrfToken, user: safeUser(user), expiresAt };
}

export async function revokeSession(jti) {
  if (jti) await AuthSession.deleteOne({ jtiHash: hashId(jti) });
}

export async function revokeAllSessions(userId) {
  await AuthSession.deleteMany({ user: userId });
}

export async function updatePassword(user, currentPassword, newPassword) {
  const stored = await User.findById(user._id).select("+passwordHash");
  if (!stored || !(await stored.comparePassword(currentPassword))) {
    throw httpError(400, "Current password is incorrect");
  }
  stored.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  stored.passwordChangedAt = new Date();
  await stored.save();
  await revokeAllSessions(stored._id);
}

export { safeUser };
