import { z } from "zod";
import { CAMPAIGN_STATUSES } from "../models/Campaign.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId");
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD").refine((value) => {
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Invalid calendar date");

const criteria = z.object({
  industry: z.string().trim().min(2).max(100).optional().nullable(),
  location: z.string().trim().min(2).max(160).optional().nullable(),
  size: z.enum(["Small", "Medium", "Large"]).optional().nullable(),
  minimumIntentScore: z.coerce.number().int().min(0).max(100).default(0)
}).strict();

export const campaignCreateSchema = z.object({
  name: z.string().trim().min(3).max(160),
  description: z.string().trim().max(3000).optional().default(""),
  startDate: dateOnly,
  endDate: dateOnly,
  status: z.enum(CAMPAIGN_STATUSES).optional().default("Draft"),
  audienceCriteria: criteria,
  targetCount: z.coerce.number().int().min(0).max(1000000).optional().default(0),
  selectedCompanyIds: z.array(objectId).max(500).optional()
}).strict().refine((value) => value.startDate <= value.endDate, {
  message: "endDate must be on or after startDate", path: ["endDate"]
});

export const campaignUpdateSchema = z.object({
  name: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().max(3000).optional(),
  startDate: dateOnly.optional(),
  endDate: dateOnly.optional(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
  audienceCriteria: criteria.optional(),
  targetCount: z.coerce.number().int().min(0).max(1000000).optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const campaignIdSchema = z.object({ id: objectId });
export const campaignCompanySchema = z.object({ id: objectId, companyId: objectId });
export const campaignLeadSchema = z.object({ leadId: objectId });
export const audiencePreviewSchema = z.object({ audienceCriteria: criteria, selectedCompanyIds: z.array(objectId).max(500).optional() }).strict();
