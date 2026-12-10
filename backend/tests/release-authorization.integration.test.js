import test from "node:test";
import assert from "node:assert/strict";

const uri = process.env.MONGODB_RELEASE_TEST_URI;
test("four-role record-scope matrix works across companies, leads, tasks, campaigns and notifications", { skip: !uri }, async () => {
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI ||= uri;
  process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
  process.env.JWT_SECRET ||= "release-test-secret-that-is-long-enough-for-hs256";
  process.env.JWT_TTL_SECONDS ||= "3600";
  process.env.JWT_ISSUER ||= "marketpulse-api";
  process.env.JWT_AUDIENCE ||= "marketpulse-web";

  const mongoose = (await import("mongoose")).default;
  const { connectDatabase, disconnectDatabase } = await import("../src/config/database.js");
  const User = (await import("../src/models/User.js")).default;
  const Company = (await import("../src/models/Company.js")).default;
  const Notification = (await import("../src/models/Notification.js")).default;
  const { listCompanies, createCompany } = await import("../src/services/company.service.js");
  const { createLead, listLeads } = await import("../src/services/lead.service.js");
  const { createTask, listTasks } = await import("../src/services/task.service.js");
  const { createCampaign } = await import("../src/services/campaign.service.js");
  const { listNotifications } = await import("../src/services/notification.service.js");
  const { analyticsCapabilities } = await import("../src/services/analytics.service.js");

  await connectDatabase(uri);
  try {
    await mongoose.connection.dropDatabase();
    await Promise.all([Notification.createIndexes()]);
    const suffix = new mongoose.Types.ObjectId().toString();
    const admin = await User.create({ name: "Release Admin", email: `admin-${suffix}@release.test`, passwordHash: "not-used", role: "Admin" });
    const manager = await User.create({ name: "Release Manager", email: `manager-${suffix}@release.test`, passwordHash: "not-used", role: "Sales Manager" });
    const rep = await User.create({ name: "Release Rep", email: `rep-${suffix}@release.test`, passwordHash: "not-used", role: "Sales Representative", manager: manager._id });
    const outsider = await User.create({ name: "Outside Rep", email: `outsider-${suffix}@release.test`, passwordHash: "not-used", role: "Sales Representative" });
    const marketing = await User.create({ name: "Release Marketing", email: `marketing-${suffix}@release.test`, passwordHash: "not-used", role: "Marketing Manager" });

    const company = await Company.create({ name: "Team Company", industry: "Technology", location: "Vadodara", size: "Medium", createdBy: manager._id, assignedTo: rep._id });
    await Company.create({ name: "Outside Company", industry: "Finance", location: "Ahmedabad", size: "Small", createdBy: outsider._id, assignedTo: outsider._id });
    const query = { page: 1, limit: 20, sortBy: "name", sortOrder: "asc" };
    assert.equal((await listCompanies(admin, query)).pagination.total, 2);
    assert.equal((await listCompanies(manager, query)).pagination.total, 1);
    assert.equal((await listCompanies(rep, query)).pagination.total, 1);
    assert.equal((await listCompanies(outsider, query)).pagination.total, 1);
    assert.equal((await listCompanies(marketing, query)).pagination.total, 2);
    await assert.rejects(() => createCompany({ name: "Forbidden", industry: "Tech", location: "Test", size: "Small" }, marketing), { statusCode: 403 });
    const ownCompany = await createCompany({ name: "Rep Created", industry: "Technology", location: "Vadodara", size: "Small" }, rep);
    assert.equal(String(ownCompany.assignedTo), String(rep._id));

    const lead = await createLead({ name: "Release lead", company: String(company._id) }, manager);
    assert.equal((await listLeads(manager, { page: 1, limit: 20 })).pagination.total, 1);
    assert.equal((await listLeads(rep, { page: 1, limit: 20 })).pagination.total, 1);
    assert.equal((await listLeads(outsider, { page: 1, limit: 20 })).pagination.total, 0);
    await assert.rejects(() => listLeads(marketing, { page: 1, limit: 20 }), { statusCode: 403 });

    const task = await createTask({ title: "Release follow-up", assignedTo: String(rep._id), dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000), company: String(company._id), lead: String(lead._id) }, admin);
    assert.equal((await listTasks(admin, { page: 1, limit: 20 })).items.length, 1);
    assert.equal((await listTasks(manager, { page: 1, limit: 20 })).items.length, 1);
    assert.equal((await listTasks(rep, { page: 1, limit: 20 })).items.length, 1);
    assert.equal((await listTasks(outsider, { page: 1, limit: 20 })).items.length, 0);
    assert.equal((await listTasks(marketing, { page: 1, limit: 20 })).items.length, 0);

    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const campaign = await createCampaign({ name: "Release campaign", startDate: today, endDate: end, status: "Draft", audienceCriteria: { minimumIntentScore: 0 }, targetCount: 0 }, marketing);
    assert.ok(campaign._id);
    await assert.rejects(() => createCampaign({ name: "Forbidden campaign", startDate: today, endDate: end, status: "Draft", audienceCriteria: { minimumIntentScore: 0 } }, rep), { statusCode: 403 });

    assert.deepEqual(analyticsCapabilities("Admin"), { salesAnalytics: true, marketingAnalytics: true });
    assert.deepEqual(analyticsCapabilities("Sales Manager"), { salesAnalytics: true, marketingAnalytics: false });
    assert.deepEqual(analyticsCapabilities("Sales Representative"), { salesAnalytics: true, marketingAnalytics: false });
    assert.deepEqual(analyticsCapabilities("Marketing Manager"), { salesAnalytics: false, marketingAnalytics: true });

    await Notification.create({ recipient: rep._id, type: "TASK_ASSIGNED", title: "Private", message: "Private inbox", dedupeKey: `release-${suffix}` });
    assert.equal((await listNotifications(rep._id)).items.length, 1);
    assert.equal((await listNotifications(outsider._id)).items.length, 0);
  } finally {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  }
});
