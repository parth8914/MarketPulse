import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Company from "../src/models/Company.js";
import Activity from "../src/models/Activity.js";
import VisitorSession from "../src/models/VisitorSession.js";
import { createVisitorSession, ingestActivity } from "../src/services/activity.service.js";

test("visitor sessions bind to company and duplicate event delivery is idempotent", { skip: !process.env.MONGODB_TEST_URI }, async () => {
  await mongoose.connect(process.env.MONGODB_TEST_URI);
  const suffix = crypto.randomBytes(5).toString("hex");
  let user, company, session;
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
    const refreshed = await Company.findById(company._id);
    assert.equal(refreshed.intentScore, 20);
    session = await VisitorSession.findOne({ company: company._id });
  } finally {
    if (company) await Activity.deleteMany({ company: company._id });
    if (session) await VisitorSession.deleteMany({ _id: session._id });
    if (company) await Company.deleteOne({ _id: company._id });
    if (user) await User.deleteOne({ _id: user._id });
    await mongoose.disconnect();
  }
});
