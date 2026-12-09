import { Router } from "express";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { requireAllowedOrigin } from "../middleware/requireAllowedOrigin.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listUsers, changeUserRole } from "../controllers/users.controller.js";

const router = Router();
router.use(authenticate);
router.get("/", authorize("Admin"), asyncHandler(listUsers));
router.patch("/:id/role", requireAllowedOrigin, requireCsrf, authorize("Admin"), asyncHandler(changeUserRole));
export default router;
