import { z } from "zod";

const objectId = z.string().regex(/^[a-f\\d]{24}$/i, "Invalid MongoDB ObjectId");
const nullableText = (max) => z.string().trim().max(max).nullable().optional();
export const contactCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  phone: nullableText(32),
  designation: nullableText(120),
  company: objectId,
  assignedTo: objectId.optional()
}).strict();
export const contactUpdateSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")).nullable(),
  phone: nullableText(32),
  designation: nullableText(120)
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be provided");
export const contactQuerySchema = z.object({
  company: objectId.optional(), search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["firstName","lastName","email","designation","createdAt","updatedAt"]).default("lastName"),
  sortOrder: z.enum(["asc","desc"]).default("asc")
}).strict();
export const idSchema = z.object({ id: objectId });
