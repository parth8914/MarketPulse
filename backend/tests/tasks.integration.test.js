import test from "node:test";
import assert from "node:assert/strict";
const uri = process.env.MONGODB_TASKS_TEST_URI || process.env.MONGODB_TEST_URI;
test("task assignment persists notifications and notification history is recipient-only", { skip: !uri }, async () => {
  const mongoose = (await import("mongoose")).default;
  const { connectDatabase, disconnectDatabase } = await import("../src/config/database.js");
  const User = (await import("../src/models/User.js")).default;
  const Task = (await import("../src/models/Task.js")).default;
  const Notification = (await import("../src/models/Notification.js")).default;
  const { createTask, updateTaskStatus, runDueTaskReminders, listTasks } = await import("../src/services/task.service.js");
  const { listNotifications, createNotification, markNotificationRead } = await import("../src/services/notification.service.js");
  await connectDatabase(uri);
  try {
    await mongoose.connection.dropDatabase();
    await Notification.createIndexes();
    const admin = await User.create({ name: "Task Admin", email: "task-admin@test.local", passwordHash: "not-used", role: "Admin" });
    const manager = await User.create({ name: "Task Manager", email: "task-manager@test.local", passwordHash: "not-used", role: "Sales Manager" });
    const assignee = await User.create({ name: "Task Rep", email: "task-rep@test.local", passwordHash: "not-used", role: "Sales Representative", manager: manager._id });
    const other = await User.create({ name: "Other Rep", email: "other-rep@test.local", passwordHash: "not-used", role: "Sales Representative" });
    const task = await createTask({ title: "Follow up with potential customer", assignedTo: String(assignee._id), dueDate: new Date(Date.now() + 60 * 60 * 1000) }, admin);
    assert.equal(task.effectiveStatus, "Pending");
    assert.equal(task.isOverdue, false);
    const inbox = await listNotifications(assignee._id, { page: 1, limit: 20 });
    assert.equal(inbox.items.length, 2);
    assert.deepEqual(new Set(inbox.items.map((item) => item.type)), new Set(["TASK_ASSIGNED", "TASK_DUE_SOON"]));
    assert.equal((await listNotifications(other._id)).items.length, 0);
    assert.equal((await listTasks(other, { page: 1, limit: 20 })).items.length, 0);
    await assert.rejects(
      () => createTask({ title: "Unauthorized assignment", assignedTo: String(other._id), dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000) }, manager),
      { statusCode: 403 }
    );
    await runDueTaskReminders();
    assert.equal(await Notification.countDocuments({ recipient: assignee._id }), 2);
    const firstNotification = inbox.items[0];
    assert.equal(await markNotificationRead(firstNotification._id, other._id), null);
    const completed = await updateTaskStatus(task._id, "Completed", assignee);
    assert.equal(completed.status, "Completed");
    await assert.rejects(() => updateTaskStatus(task._id, "Pending", assignee), { statusCode: 409 });
    const dedupeKey = "integration-idempotency-key";
    const payload = { recipient: assignee._id, type: "TASK_ASSIGNED", title: "Once", message: "Once only", dedupeKey };
    await createNotification(payload); await createNotification(payload);
    assert.equal(await Notification.countDocuments({ dedupeKey }), 1);
    assert.equal(await Task.countDocuments({ _id: task._id }), 1);
  } finally { await mongoose.connection.dropDatabase(); await disconnectDatabase(); }
});
