import { Router } from "express";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listCompaniesController, createCompanyController, getCompanyController, updateCompanyController, archiveCompanyController } from "../controllers/companies.controller.js";

const router = Router();
router.use(authenticate);
router.get("/", asyncHandler(listCompaniesController));
router.post("/", requireCsrf, asyncHandler(createCompanyController));
router.get("/:id", asyncHandler(getCompanyController));
router.put("/:id", requireCsrf, asyncHandler(updateCompanyController));
router.delete("/:id", requireCsrf, asyncHandler(archiveCompanyController));
export default router;
