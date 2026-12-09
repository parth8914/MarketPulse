import { createVisitorSessionSchema, ingestActivitySchema, companyActivityQuerySchema, companyIdSchema } from "../validators/activity.schemas.js";
import { createVisitorSession, ingestActivity, listCompanyActivities, issueCompanyTrackingKey } from "../services/activity.service.js";
import { httpError } from "../utils/httpError.js";
const parse = (schema, value) => { const result = schema.safeParse(value); if (!result.success) throw httpError(400, result.error.issues.map(x => x.message).join(", ")); return result.data; };
export async function createVisitorSessionController(req, res) {
  const input = parse(createVisitorSessionSchema, req.body);
  const data = await createVisitorSession(input.siteKey, req.get("origin"));
  res.status(201).json({ success: true, data });
}
export async function ingestActivityController(req, res) {
  const input = parse(ingestActivitySchema, req.body);
  const data = await ingestActivity(input, req.get("origin"));
  res.status(data.duplicate ? 200 : 201).json({ success: true, data });
}
export async function listCompanyActivitiesController(req, res) {
  const { id } = parse(companyIdSchema, req.params);
  const query = parse(companyActivityQuerySchema, req.query);
  res.json({ success: true, data: await listCompanyActivities(id, req.user, query) });
}
export async function issueCompanyTrackingKeyController(req, res) {
  const { id } = parse(companyIdSchema, req.params);
  const data = await issueCompanyTrackingKey(id, req.user);
  res.status(201).json({ success: true, data });
}
