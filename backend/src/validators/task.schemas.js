import { z } from "zod";
const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid MongoDB ObjectId");
const dueDate = z.coerce.date().refine((date) => !Number.isNaN(date.getTime()), "Invalid due date");
export const taskCreateSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(3000).optional(),
  assignedTo: objectId,
  dueDate,
  company: objectId.nullable().optional(),
  lead: objectId.nullable().optional()
}).strict().refine((value) => !value.company || !value.lead || true, "Invalid task links");
export const taskUpdateSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().max(3000).optional(),
  assignedTo: objectId.optional(),
  dueDate: dueDate.optional(),
  company: objectId.nullable().optional(),
  lead: objectId.nullable().optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required");
export const taskStatusSchema = z.object({ status: z.enum(["Pending", "In Progress", "Completed", "Cancelled"]) }).strict();
export const taskQuerySchema = z.object({
  status: z.enum(["Pending", "In Progress", "Completed", "Cancelled", "Overdue"]).optional(),
  assignedTo: objectId.optional(),
  dueBefore: dueDate.optional(),
  dueAfter: dueDate.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();
export const taskIdSchema = z.object({ id: objectId });
export const notificationQuerySchema = z.object({
  unreadOnly: z.enum(["true", "false"]).default("false"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30)
}).strict();
