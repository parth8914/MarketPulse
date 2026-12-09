import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuthSession from "../models/AuthSession.js";
import crypto from "node:crypto";
import { env } from "../config/env.js";
import { httpError } from "../utils/httpError.js";

const hashId = (value) => crypto.createHash("sha256").update(value).digest("hex");

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[env.AUTH_COOKIE_NAME];
    if (!token) throw httpError(401, "Authentication required");

    const claims = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"], issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE
    });
    if (!claims.sub || !claims.jti || !claims.csrf) throw httpError(401, "Invalid authentication token");

    const session = await AuthSession.findOne({
      user: claims.sub, jtiHash: hashId(claims.jti), expiresAt: { $gt: new Date() }
    });
    if (!session) throw httpError(401, "Session expired or revoked");

    const user = await User.findById(claims.sub);
    if (!user || !user.isActive) throw httpError(401, "Account is unavailable");

    req.user = user;
    req.auth = { jti: claims.jti, csrfToken: claims.csrf };
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
      return next(httpError(401, "Invalid or expired authentication token"));
    }
    next(error);
  }
}

export function requireCsrf(req, res, next) {
  const header = req.get("x-csrf-token");
  const supplied = Buffer.from(header || "");\n  const expected = Buffer.from(req.auth?.csrfToken || "");\n  if (!header || supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    return next(httpError(403, "CSRF validation failed"));
  }
  next();
}
