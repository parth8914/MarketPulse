import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Company from "../src/models/Company.js";
import Activity from "../src/models/Activity.js";
import VisitorSession from "../src/models/VisitorSession.js";
import { createVisitorSession, ingestActivity } from "../src/services/activity.service.js";
import { recalculateCompanyIntent } from "../src/services/activity-scoring.service.js";\n\nconst activityTestUri = process.env.MONGODB_ACTIVITY_TEST_URI || process.env.MONGODB_TEST_URI;

test("visitor sessions bind to company and duplicate event delivery is idempotent", { skip: !activityTestUri }, async () => {
  await mongoose.connect(activityTestUri);
  await Activity.createIndexes();
  const suffix = crypto.randomBytes(5).toString("hex");
  let user, company;
  try {
    user = await User.create({ name: "Tracking Test", email: "tracking-" + suffix + "@example.test", passwordHash: "not-used", role: "Admin" });
    const siteKey = crypto.randomBytes(32).toString("base64url");
    company = await Company.create({
      name: "Tracking Test Company " + suffix, website: "https://tracking-" + suffix + ".example.test",
      industry: "Technology", location: "Test", size: "Small",
      createdBy: user._id, assignedTo: user._id,
      websiteTrackingKeyHash: crypto.createHash("sha256").update(siteKey).digest("hex")
    });
    const created = await createVisitorSession(siteKey, company.website);
    const input = { eventType: "PRICING_PAGE_VISIT", sessionId: created.sessionId, eventId: "event-id-" + suffix + "-0001", pagePath: "/pricing", metadata: {} };
    const first = await ingestActivity(input, company.website);
    const replay = await ingestActivity(input, company.website);
    assert.equal(first.duplicate, false);
    assert.equal(replay.duplicate, true);
    assert.equal(await Activity.countDocuments({ company: company._id }), 1);
    let refreshed = await Company.findById(company._id);
    assert.equal(refreshed.intentScore, 20);
    assert.equal(refreshed.intentLevel, "Low");
    assert.equal(refreshed.intentScoreBreakdown.pricingPageVisits.points, 20);

    const sessionDoc = await VisitorSession.findOne({ company: company._id });
    const baseTime = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await Activity.create([
      { company: company._id, visitorSession: sessionDoc._id, eventId: "homepage-" + suffix + "-0001", eventType: "HOMEPAGE_VISIT", pagePath: "/", occurredAt: baseTime, scoreWeight: 5 },
      { company: company._id, visitorSession: sessionDoc._id, eventId: "product-" + suffix + "-0001", eventType: "PRODUCT_PAGE_VISIT", pagePath: "/product", occurredAt: new Date(baseTime.getTime() + 1000), scoreWeight: 10 },
      { company: company._id, visitorSession: sessionDoc._id, eventId: "brochure-" + suffix + "-0001", eventType: "BROCHURE_DOWNLOAD", pagePath: "/brochure", occurredAt: new Date(baseTime.getTime() + 2000), scoreWeight: 15 },
      { company: company._id, visitorSession: sessionDoc._id, eventId: "visit-" + suffix + "-0001", eventType: "WEBSITE_VISIT", pagePath: "/", occurredAt: baseTime, scoreWeight: 0 },
      { company: company._id, visitorSession: sessionDoc._id, eventId: "visit-" + suffix + "-0002", eventType: "WEBSITE_VISIT", pagePath: "/", occurredAt: new Date(baseTime.getTime() + 31 * 60 * 1000), scoreWeight: 0 }
    ]);
    const concurrentScores = await Promise.all(Array.from({ length: 5 }, () => recalculateCompanyIntent(company._id)));
    const rescored = concurrentScores[0];
    assert.ok(concurrentScores.every(item => item.score === 60 && item.version === 6));
    assert.equal(rescored.score, 60);
    assert.equal(rescored.intentLevel, "Medium");
    assert.equal(rescored.breakdown.repeatedWebsiteVisits.count, 1);
    assert.equal(rescored.breakdown.repeatedWebsiteVisits.points, 10);
    refreshed = await Company.findById(company._id);
    assert.equal(refreshed.intentScoringVersion, 6);
  } finally {
    if (company) await Activity.deleteMany({ company: company._id });
    if (company) await VisitorSession.deleteMany({ company: company._id });
    if (company) await Company.deleteOne({ _id: company._id });
    if (user) await User.deleteOne({ _id: user._id });
    await mongoose.disconnect();
  }
});
