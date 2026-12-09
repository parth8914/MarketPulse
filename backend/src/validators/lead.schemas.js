import { z } from "zod";
import { LEAD_STAGES } from "../models/Lead.js";

const objectId = z.string().regex(/^[a-f\\d]{24}$/i, "Invalid MongoDB ObjectId");
const nullableText = (max) => z.string().trim().max(max).nullable().optional();
export const leadCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  company: objectId,
  contact: objectId.optional().nullable(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  phone: nullableText(32),
  assignedTo: objectId.optional(),
  estimatedValue: z.union([z.null(), z.coerce.number().min(0).max(1000000000000000)]).optional(),
  expectedCloseDate: z.coerce.date().optional().nullable(),
  notes: nullableText(5000)
}).strict();
export const leadUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")).nullable(),
  phone: nullableText(32),
  estimatedValue: z.union([z.null(), z.coerce.number().min(0).max(1000000000000000)]).optional(),
  expectedCloseDate: z.coerce.date().optional().nullable(),
  notes: nullableText(5000)
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be provided");
export const leadStageSchema = z.object({ stage: z.enum(LEAD_STAGES), details: z.string().trim().max(500).optional() }).strict();
export const leadAssignmentSchema = z.object({ assignedTo: objectId, details: z.string().trim().max(500).optional() }).strict();
export const leadQuerySchema = z.object({
  company: objectId.optional(), assignedTo: objectId.optional(),
  stage: z.enum(LEAD_STAGES).optional(), search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["name","stage","estimatedValue","expectedCloseDate","createdAt","updatedAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc","desc"]).default("desc")
}).strict();
export const idSchema = z.object({ id: objectId });
