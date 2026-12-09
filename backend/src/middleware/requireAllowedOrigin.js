import { env } from "../config/env.js";
import { httpError } from "../utils/httpError.js";

export function requireAllowedOrigin(req, res, next) {
  const origin = req.get("origin");
  if (!origin || !env.allowedOrigins.includes(origin)) {
    return next(httpError(403, "Request origin is not allowed"));
  }
  next();
}
