import { z } from "zod";

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Dates must be valid YYYY-MM-DD calendar dates");

const timezone = z.string().min(1).max(80).refine((value) => {
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date()); return true; }
  catch { return false; }
}, "timezone must be a valid IANA timezone");

export const dashboardQuerySchema = z.object({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  timezone: timezone.default("UTC")
}).strict().refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "from must be on or before to"
}).refine((value) => {
  if (!value.from || !value.to) return true;
  return (Date.parse(value.to + "T00:00:00Z") - Date.parse(value.from + "T00:00:00Z")) / 86400000 <= 730;
}, "Date range cannot exceed 731 calendar days");
