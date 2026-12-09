import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";

const uri = process.env.MONGODB_TEST_URI;
test("CRM relationships, team scope, assignment and lead history persist", { skip: !uri }, async () => {
  const mongoose = (await import("mongoose")).default;
  const { connectDatabase, disconnectDatabase } = await import("../src/config/database.js");
  const User = (await import("../src/models/User.js")).default;
  const Company = (await import("../src/models/Company.js")).default;
  const { createContact, getContact } = await import("../src/services/contact.service.js");
  const { createLead, getLead, assignLead, transitionLead } = await import("../src/services/lead.service.js");
  await connectDatabase(uri);
  try {
    await mongoose.connection.dropDatabase();
    const passwordHash = await bcrypt.hash("IntegrationOnlyPassword123!", 10);
    const manager = await User.create({ name: "Manager One", email: "manager@crm.test", passwordHash, role: "Sales Manager" });
    const rep = await User.create({ name: "Rep One", email: "rep@crm.test", passwordHash, role: "Sales Representative", manager: manager._id });
    const outsider = await User.create({ name: "Rep Two", email: "outsider@crm.test", passwordHash, role: "Sales Representative" });
    const company = await Company.create({ name: "CRM Test Company", industry: "Technology", location: "Vadodara", size: "Medium", createdBy: manager._id, assignedTo: rep._id });
    const contact = await createContact({ firstName: "Rahul", lastName: "Sharma", company: company._id.toString() }, rep);
    assert.equal(String(contact.company), String(company._id));
    const lead = await createLead({ name: "Rahul Sharma Opportunity", company: company._id.toString(), contact: contact._id.toString() }, manager);
    assert.equal(String(lead.assignedTo), String(rep._id));
    await assignLead(lead._id.toString(), manager._id.toString(), manager, "Manager taking ownership");
    await transitionLead(lead._id.toString(), "Contacted", manager);
    await transitionLead(lead._id.toString(), "Qualified", manager);
    const saved = await getLead(lead._id.toString(), manager);
    assert.equal(saved.stage, "Qualified");
    assert.deepEqual(saved.history.map((event) => event.event), ["created", "assigned", "assigned", "stage_changed", "stage_changed"]);
    await assert.rejects(() => getLead(lead._id.toString(), outsider), { statusCode: 404 });
    await assert.rejects(() => getContact(contact._id.toString(), outsider), { statusCode: 404 });
    await assert.rejects(() => transitionLead(lead._id.toString(), "New", manager), { statusCode: 409 });
  } finally {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  }
});
