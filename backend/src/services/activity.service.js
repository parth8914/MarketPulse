import crypto from "node:crypto";
import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import VisitorSession from "../models/VisitorSession.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";
import { recalculateCompanyIntent } from "./activity-scoring.service.js";

const SESSION_TTL_DAYS = 30;
const REPEAT_VISIT_WINDOW_MS = 30 * 60 * 1000;
const WEIGHTS = { HOMEPAGE_VISIT: 5, WEBSITE_VISIT: 10, PRODUCT_PAGE_VISIT: 10, PRICING_PAGE_VISIT: 20, BROCHURE_DOWNLOAD: 15, CONTACT_FORM_SUBMISSION: 30 };
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
function normalizeOrigin(value) {
  try { return new URL(value).origin; } catch { return null; }
}
function companyOrigin(company) {
  try { return company.website ? new URL(company.website).origin : null; } catch { return null; }
}
export async function createVisitorSession(siteKey, requestOrigin) {
  const origin = normalizeOrigin(requestOrigin || "");
  if (!origin) throw httpError(403, "A valid website origin is required");
  const company = await Company.findOne({ websiteTrackingKeyHash: hash(siteKey), isArchived: false }).select("_id website");
  if (!company || companyOrigin(company) !== origin) throw httpError(403, "Website is not registered for tracking");
  const now = new Date();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiry = new Date(now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await VisitorSession.create({ tokenHash: hash(token), company: company._id, origin, firstSeenAt: now, lastSeenAt: now, visitCount: 1, expiresAt: expiry });
  return { sessionId: token, expiresAt: expiry };
}
export async function ingestActivity(input, requestOrigin) {
  const origin = normalizeOrigin(requestOrigin || "");
  if (!origin) throw httpError(403, "A valid website origin is required");
  const session = await VisitorSession.findOne({ tokenHash: hash(input.sessionId), expiresAt: { $gt: new Date() }, revokedAt: null });
  if (!session || session.origin !== origin) throw httpError(401, "Visitor session is invalid or expired");
  const company = await Company.findOne({ _id: session.company, isArchived: false }).select("_id website");
  if (!company || companyOrigin(company) !== origin) throw httpError(403, "Website association is no longer valid");

  const now = new Date();
  if (now.getTime() - session.lastSeenAt.getTime() >= REPEAT_VISIT_WINDOW_MS) session.visitCount += 1;
  if (now.getTime() - session.lastSeenAt.getTime() > 60_000) session.lastSeenAt = now;
  if (session.isModified()) await session.save();

  try {
    const activity = await Activity.create({
      company: company._id, visitorSession: session._id, eventId: input.eventId,
      eventType: input.eventType, pagePath: input.pagePath, metadata: input.metadata,
      occurredAt: now, scoreWeight: WEIGHTS[input.eventType]
    });
    const scoring = await recalculateCompanyIntent(company._id);
    return { activity, duplicate: false, visitCount: session.visitCount, scoring };
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await Activity.findOne({ visitorSession: session._id, eventId: input.eventId }).lean();
      if (existing) {
        const scoring = await recalculateCompanyIntent(company._id);
        return { activity: existing, duplicate: true, visitCount: session.visitCount, scoring };
      }
    }
    throw error;
  }
}
export async function listCompanyActivities(companyId, user, query) {
  if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID");
  const { assertCompanyAccess } = await import("./crm-access.service.js");
  await assertCompanyAccess(companyId, user);
  const filter = { company: companyId };
  if (query.eventType) filter.eventType = query.eventType;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Activity.find(filter).sort({ occurredAt: -1, _id: -1 }).skip(skip).limit(query.limit)
      .select("eventType pagePath metadata occurredAt visitorSession").populate("visitorSession", "visitCount firstSeenAt").lean(),
    Activity.countDocuments(filter)
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function issueCompanyTrackingKey(companyId, user) {
  const { assertCompanyAccess } = await import("./crm-access.service.js");
  const company = await assertCompanyAccess(companyId, user);
  if (!["Admin", "Sales Manager"].includes(user.role)) throw httpError(403, "Only Admins and Sales Managers can manage website tracking keys");
  if (!company.website) throw httpError(400, "Add a company website before issuing a tracking key");
  const key = crypto.randomBytes(32).toString("base64url");
  company.websiteTrackingKeyHash = hash(key);
  company.websiteTrackingKeyRotatedAt = new Date();
  await company.save();
  return { siteKey: key, origin: companyOrigin(company) };
}
