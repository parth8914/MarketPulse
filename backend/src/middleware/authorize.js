import { httpError } from "../utils/httpError.js";

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return next(httpError(401, "Authentication required"));
  if (!allowedRoles.includes(req.user.role)) return next(httpError(403, "You do not have permission to perform this action"));
  next();
};
