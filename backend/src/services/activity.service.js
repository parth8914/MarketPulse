import crypto from "node:crypto";
import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import VisitorSession from "../models/VisitorSession.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";
import { INTENT_SCORING_CONFIG } from "../config/intent-scoring.config.js";
import { recalculateCompanyIntent } from "./activity-scoring.service.js";
import { createNotification } from "./notification.service.js";

const SESSION_TTL_DAYS = 30;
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

async function updateVisitWindow(session, eventType, occurredAt) {
  if (eventType !== "WEBSITE_VISIT") return;
  const cutoff = new Date(occurredAt.getTime() - INTENT_SCORING_CONFIG.REPEAT_VISIT_WINDOW_MS);
  // The inactivity check and visit counter increment are one atomic operation.
  await VisitorSession.updateOne(
    { _id: session._id },
    [{
      $set: {
        visitCount: {
          $cond: [
            { $lte: ["$lastSeenAt", cutoff] },
            { $add: [{ $ifNull: ["$visitCount", 1] }, 1] },
            { $ifNull: ["$visitCount", 1] }
          ]
        },
        lastSeenAt: occurredAt
      }
    }]
  );
}

export async function ingestActivity(input, requestOrigin) {
  const origin = normalizeOrigin(requestOrigin || "");
  if (!origin) throw httpError(403, "A valid website origin is required");
  const session = await VisitorSession.findOne({ tokenHash: hash(input.sessionId), expiresAt: { $gt: new Date() }, revokedAt: null });
  if (!session || session.origin !== origin) throw httpError(401, "Visitor session is invalid or expired");
  const company = await Company.findOne({ _id: session.company, isArchived: false }).select("_id website");
  if (!company || companyOrigin(company) !== origin) throw httpError(403, "Website association is no longer valid");

  const occurredAt = new Date();
  try {
    // The unique (visitorSession,eventId) index is the idempotency boundary.
    const activity = await Activity.create({
      company: company._id,
      visitorSession: session._id,
      eventId: input.eventId,
      eventType: input.eventType,
      pagePath: input.pagePath,
      metadata: input.metadata,
      occurredAt,
      scoreWeight: INTENT_SCORING_CONFIG.EVENT_POINTS[input.eventType],
      scoringVersion: INTENT_SCORING_CONFIG.VERSION
    });
    // Duplicate deliveries never reach this state mutation.
    await updateVisitWindow(session, input.eventType, occurredAt);
    const before = await Company.findById(company._id).select("intentScore assignedTo name").lean();
    const scoring = await recalculateCompanyIntent(company._id);
    if (before && (before.intentScore || 0) < 70 && scoring.score >= 70) {
      await createNotification({ recipient: before.assignedTo, type: "HIGH_INTENT_COMPANY", title: "High-intent company detected", message: `${before.name} reached an intent score of ${scoring.score}.`, entityType: "Company", entityId: company._id, payload: { companyId: String(company._id), intentScore: scoring.score }, dedupeKey: `high-intent:${company._id}:${scoring.version}` });
    }
    const visit = input.eventType === "WEBSITE_VISIT"
      ? await VisitorSession.findById(session._id).select("visitCount").lean()
      : null;
    return { activity, duplicate: false, visitCount: visit?.visitCount ?? session.visitCount, scoring };
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await Activity.findOne({ visitorSession: session._id, eventId: input.eventId }).lean();
      if (existing) {
        // A retry repairs a score snapshot if the original request failed after insert.
        const scoring = await recalculateCompanyIntent(company._id);
        const visit = await VisitorSession.findById(session._id).select("visitCount").lean();
        return { activity: existing, duplicate: true, visitCount: visit?.visitCount ?? session.visitCount, scoring };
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
