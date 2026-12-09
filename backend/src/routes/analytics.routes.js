import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { dashboardAnalyticsController } from "../controllers/analytics.controller.js";

const router = Router();
router.use(authenticate);
router.get("/dashboard", asyncHandler(dashboardAnalyticsController));
export default router;
