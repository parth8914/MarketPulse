import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createVisitorSessionController, ingestActivityController, listCompanyActivitiesController, issueCompanyTrackingKeyController } from "../controllers/activities.controller.js";

const router = Router();
const visitorLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false, message: { success: false, message: "Too many tracking requests; try again shortly" } });
const sessionLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false, message: { success: false, message: "Too many visitor sessions; try again later" } });

router.post("/tracking/session", sessionLimiter, asyncHandler(createVisitorSessionController));
router.post("/tracking/events", visitorLimiter, asyncHandler(ingestActivityController));
router.use(authenticate);
router.get("/companies/:id", asyncHandler(listCompanyActivitiesController));
router.post("/companies/:id/tracking-key", requireCsrf, asyncHandler(issueCompanyTrackingKeyController));
export default router;
