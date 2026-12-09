import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Company from "../models/Company.js";
import { INTENT_SCORING_CONFIG, classifyIntentScore } from "../config/intent-scoring.config.js";

const emptyMetric = () => ({ count: 0, points: 0 });

export function calculateIntentScore({ byType = [], repeatedVisitCount = 0 } = {}) {
  const breakdown = {
    homepageVisits: emptyMetric(),
    productPageVisits: emptyMetric(),
    pricingPageVisits: emptyMetric(),
    brochureDownloads: emptyMetric(),
    contactFormSubmissions: emptyMetric(),
    repeatedWebsiteVisits: {
      count: repeatedVisitCount,
      points: repeatedVisitCount * INTENT_SCORING_CONFIG.REPEAT_VISIT_POINTS
    },
    rawTotal: 0,
    cappedPoints: 0
  };

  for (const row of byType) {
    const key = INTENT_SCORING_CONFIG.BREAKDOWN_KEYS[row._id];
    if (!key || row._id === "WEBSITE_VISIT") continue;
    breakdown[key] = { count: row.count, points: row.points };
  }

  const rawTotal = Object.values(breakdown)
    .filter(value => value && typeof value === "object" && "points" in value)
    .reduce((sum, value) => sum + value.points, 0);
  const score = Math.min(INTENT_SCORING_CONFIG.MAX_SCORE, rawTotal);
  breakdown.rawTotal = rawTotal;
  breakdown.cappedPoints = rawTotal - score;
  return { score, intentLevel: classifyIntentScore(score), breakdown };
}

async function readScoringSnapshot(companyObjectId) {
  // A single aggregation command ties the activity count and category totals
  // together. Sorting before grouping preserves each session's visit order.
  const [result = {}] = await Activity.aggregate([
    { $match: { company: companyObjectId } },
    {
      $facet: {
        totals: [{ $count: "count" }],
        byType: [{
          $group: {
            _id: "$eventType",
            count: { $sum: 1 },
            points: { $sum: "$scoreWeight" }
          }
        }],
        repeatedVisits: [
          { $match: { eventType: "WEBSITE_VISIT" } },
          { $sort: { visitorSession: 1, occurredAt: 1, _id: 1 } },
          {
            $group: {
              _id: "$visitorSession",
              visitTimes: { $push: "$occurredAt" }
            }
          }
        ]
      }
    }
  ]).allowDiskUse(true);

  let repeatedVisitCount = 0;
  for (const session of result.repeatedVisits || []) {
    let previous = null;
    for (const timestamp of session.visitTimes || []) {
      const current = new Date(timestamp).getTime();
      if (previous !== null && current - previous >= INTENT_SCORING_CONFIG.REPEAT_VISIT_WINDOW_MS) {
        repeatedVisitCount += 1;
      }
      previous = current;
    }
  }

  const activityCount = result.totals?.[0]?.count || 0;
  return {
    activityCount,
    ...calculateIntentScore({ byType: result.byType || [], repeatedVisitCount })
  };
}

export async function recalculateCompanyIntent(companyId) {
  if (!mongoose.isValidObjectId(companyId)) throw new TypeError("Invalid company ID");
  const companyObjectId = new mongoose.Types.ObjectId(companyId);

  // Replace-based recomputation is retry-safe. Compare-and-set prevents a
  // concurrent stale snapshot from overwriting a newer Activity count.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const snapshot = await readScoringSnapshot(companyObjectId);
    const company = await Company.findOne({ _id: companyObjectId, isArchived: false })
      .select("intentScoringVersion")
      .lean();
    if (!company) return null;

    const currentVersion = company.intentScoringVersion || 0;
    if (currentVersion === snapshot.activityCount) {
      return {
        score: snapshot.score,
        intentLevel: snapshot.intentLevel,
        breakdown: snapshot.breakdown,
        version: snapshot.activityCount
      };
    }

    const versionCondition = currentVersion === 0
      ? { $or: [{ intentScoringVersion: 0 }, { intentScoringVersion: { $exists: false } }] }
      : { intentScoringVersion: currentVersion };
    const updated = await Company.updateOne(
      { _id: companyObjectId, isArchived: false, ...versionCondition },
      {
        $set: {
          intentScore: snapshot.score,
          intentLevel: snapshot.intentLevel,
          intentScoreBreakdown: snapshot.breakdown,
          intentScoringVersion: snapshot.activityCount,
          intentScoreUpdatedAt: new Date()
        }
      }
    );

    if (updated.modifiedCount === 1) {
      return {
        score: snapshot.score,
        intentLevel: snapshot.intentLevel,
        breakdown: snapshot.breakdown,
        version: snapshot.activityCount
      };
    }
  }

  const error = new Error("Intent score changed concurrently; retry the scoring operation");
  error.statusCode = 503;
  throw error;
}
