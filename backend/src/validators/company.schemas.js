import { z } from "zod";
import { COMPANY_SIZES, COMPANY_STATUSES } from "../models/Company.js";

const optionalText = (max) => z.string().trim().max(max).optional().nullable();
const objectId = z.string().regex(/^[a-f\\d]{24}$/i, "Invalid MongoDB ObjectId");

export const companyCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  website: z.string().trim().url().max(2048).optional().or(z.literal("")),
  industry: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(160),
  employeeCount: z.union([z.null(), z.coerce.number().int().min(0).max(100000000)]).optional(),
  annualRevenue: z.union([z.null(), z.coerce.number().min(0).max(1000000000000000)]).optional(),
  size: z.enum(COMPANY_SIZES),
  status: z.enum(COMPANY_STATUSES).default("Prospect"),
  assignedTo: objectId.optional()
}).strict();

export const companyUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  website: z.string().trim().url().max(2048).optional().or(z.literal("")).nullable(),
  industry: z.string().trim().min(2).max(100).optional(),
  location: z.string().trim().min(2).max(160).optional(),
  employeeCount: z.union([z.null(), z.coerce.number().int().min(0).max(100000000)]).optional(),
  annualRevenue: z.union([z.null(), z.coerce.number().min(0).max(1000000000000000)]).optional(),
  size: z.enum(COMPANY_SIZES).optional(),
  status: z.enum(COMPANY_STATUSES).optional(),
  assignedTo: objectId.optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be provided");

export const companyIdSchema = z.object({ id: objectId });
export const companyListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  industry: z.string().trim().max(100).optional(),
  location: z.string().trim().max(160).optional(),
  size: z.enum(COMPANY_SIZES).optional(),
  status: z.enum(COMPANY_STATUSES).optional(),
  minIntent: z.coerce.number().int().min(0).max(100).optional(),
  maxIntent: z.coerce.number().int().min(0).max(100).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["name", "industry", "location", "size", "status", "intentScore", "createdAt", "updatedAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc")
}).strict().refine((q) => q.minIntent === undefined || q.maxIntent === undefined || q.minIntent <= q.maxIntent, {
  message: "minIntent must be less than or equal to maxIntent"
});
