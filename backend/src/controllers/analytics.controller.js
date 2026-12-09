import { dashboardQuerySchema } from "../validators/analytics.schemas.js";
import { getDashboardAnalytics } from "../services/analytics.service.js";
import { httpError } from "../utils/httpError.js";

export async function dashboardAnalyticsController(req, res) {
  const parsed = dashboardQuerySchema.safeParse(req.query);
  if (!parsed.success) throw httpError(400, parsed.error.issues.map((issue) => issue.message).join(", "));
  const data = await getDashboardAnalytics(req.user, parsed.data);
  res.json({ success: true, data });
}
