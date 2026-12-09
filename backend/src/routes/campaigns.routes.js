import { Router } from "express";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as controller from "../controllers/campaigns.controller.js";

const router = Router();
router.use(authenticate, authorize("Admin", "Marketing Manager"));
router.get("/", asyncHandler(controller.list));
router.post("/audience/preview", requireCsrf, asyncHandler(controller.preview));
router.post("/", requireCsrf, asyncHandler(controller.create));
router.get("/:id", asyncHandler(controller.detail));
router.put("/:id", requireCsrf, asyncHandler(controller.update));
router.delete("/:id", requireCsrf, asyncHandler(controller.remove));
router.post("/:id/audience/refresh", requireCsrf, asyncHandler(controller.refresh));
router.post("/:id/companies/:companyId", requireCsrf, asyncHandler(controller.addCompany));
router.delete("/:id/companies/:companyId", requireCsrf, asyncHandler(controller.removeCompany));
router.post("/:id/companies/:companyId/conversions", requireCsrf, asyncHandler(controller.convert));
export default router;
