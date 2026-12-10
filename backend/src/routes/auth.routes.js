import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { requireAllowedOrigin } from "../middleware/requireAllowedOrigin.js";
import {
  registerController, loginController, logoutController, meController,
  updateProfileController, changePasswordController
} from "../controllers/auth.controller.js";

const router = Router();
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many registration attempts. Please try again later." }
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts. Please try again later." }
});

router.post("/register", requireAllowedOrigin, registerLimiter, asyncHandler(registerController));
router.post("/login", requireAllowedOrigin, loginLimiter, asyncHandler(loginController));
router.get("/me", authenticate, asyncHandler(meController));
router.post("/logout", requireAllowedOrigin, authenticate, requireCsrf, asyncHandler(logoutController));
router.patch("/profile", requireAllowedOrigin, authenticate, requireCsrf, asyncHandler(updateProfileController));
router.patch("/password", requireAllowedOrigin, authenticate, requireCsrf, asyncHandler(changePasswordController));

export default router;
