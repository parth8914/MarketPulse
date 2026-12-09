import { z } from "zod";
import { ACTIVITY_EVENT_TYPES } from "../models/Activity.js";

const code = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,80}$/).optional();
export const createVisitorSessionSchema = z.object({ siteKey: z.string().min(32).max(128) }).strict();
export const ingestActivitySchema = z.object({
  eventType: z.enum(ACTIVITY_EVENT_TYPES),
  sessionId: z.string().min(32).max(128),
  eventId: z.string().min(16).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  pagePath: z.string().trim().min(1).max(500).regex(/^\/(?!\/)[^\s<>?#]*$/),
  metadata: z.object({ productCode: code, assetCode: code, formCode: code }).strict().optional().default({})
}).strict().superRefine((value, ctx) => {
  const allowed = {
    HOMEPAGE_VISIT: [], WEBSITE_VISIT: [],
    PRODUCT_PAGE_VISIT: ["productCode"],
    PRICING_PAGE_VISIT: [],
    BROCHURE_DOWNLOAD: ["assetCode"],
    CONTACT_FORM_SUBMISSION: ["formCode"]
  };
  for (const key of Object.keys(value.metadata)) {
    if (!allowed[value.eventType].includes(key)) ctx.addIssue({ code: "custom", path: ["metadata", key], message: "Metadata field is not valid for this event type" });
  }
  if (value.eventType === "HOMEPAGE_VISIT" && value.pagePath !== "/") ctx.addIssue({ code: "custom", path: ["pagePath"], message: "Homepage visits must use the root path" });
  if (value.eventType === "PRICING_PAGE_VISIT" && !/^\/pricing\/?$/.test(value.pagePath)) ctx.addIssue({ code: "custom", path: ["pagePath"], message: "Pricing visits must use the pricing path" });
  if (value.eventType === "PRODUCT_PAGE_VISIT" && !/^\/products?\//.test(value.pagePath)) ctx.addIssue({ code: "custom", path: ["pagePath"], message: "Product visits must use a product path" });
});
export const companyActivityQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  eventType: z.enum(ACTIVITY_EVENT_TYPES).optional()
}).strict();
export const companyIdSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });
