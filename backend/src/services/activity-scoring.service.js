import Activity from "../models/Activity.js";
import Company from "../models/Company.js";

const PER_TYPE_CAP = {
  HOMEPAGE_VISIT: 50,
  WEBSITE_VISIT: 100,
  PRODUCT_PAGE_VISIT: 50,
  PRICING_PAGE_VISIT: 100,
  BROCHURE_DOWNLOAD: 75,
  CONTACT_FORM_SUBMISSION: 100
};

// Count each event category once per visitor session, so event spam within a tab
// cannot inflate the score. Repeated-visit points activate after the session's
// server-observed visitCount exceeds one.
export async function recalculateCompanyIntent(companyId) {
  const rows = await Activity.aggregate([
    { $match: { company: companyId } },
    { $group: { _id: { eventType: "$eventType", visitorSession: "$visitorSession" }, scoreWeight: { $max: "$scoreWeight" } } },
    { $lookup: { from: "visitorsessions", localField: "_id.visitorSession", foreignField: "_id", as: "session" } },
    { $unwind: "$session" },
    { $match: { $or: [{ "_id.eventType": { $ne: "WEBSITE_VISIT" } }, { "session.visitCount": { $gt: 1 } }] } },
    { $group: { _id: "$_id.eventType", points: { $sum: "$scoreWeight" } } }
  ]);
  const score = Math.min(100, rows.reduce((total, row) => total + Math.min(row.points, PER_TYPE_CAP[row._id] || 0), 0));
  const intentLevel = score >= 70 ? "High" : score >= 40 ? "Medium" : "Low";
  await Company.updateOne({ _id: companyId, isArchived: false }, { $set: { intentScore: score, intentLevel } });
  return { score, intentLevel };
}
