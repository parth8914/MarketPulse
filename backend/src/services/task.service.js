import mongoose from "mongoose";
import Task, { TASK_STATUSES } from "../models/Task.js";
import User from "../models/User.js";
import Lead from "../models/Lead.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";
import { salesScope } from "./crm-access.service.js";
import { createNotification } from "./notification.service.js";

function checkId(id) { if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid task ID"); }
export function isTaskOverdue(task, now = new Date()) {
  return !["Completed", "Cancelled"].includes(task.status) && new Date(task.dueDate) < now;
}
function serializeTask(task) {
  const value = task.toObject ? task.toObject() : { ...task };
  value.isOverdue = isTaskOverdue(value);
  value.effectiveStatus = value.isOverdue ? "Overdue" : value.status;
  return value;
}
async function taskScope(user) {
  if (user.role === "Admin") return {};
  if (user.role === "Sales Manager") return { assignedTo: await salesScope(user) };
  return { assignedTo: user._id };
}
async function assertAssignment(assigneeId, actor) {
  if (!mongoose.isValidObjectId(assigneeId)) throw httpError(400, "Invalid assignee ID");
  const target = await User.findOne({ _id: assigneeId, isActive: true }).select("_id role manager");
  if (!target) throw httpError(400, "Assignee must be an active user");
  if (actor.role === "Admin") return target;
  if (String(target._id) === String(actor._id)) return target;
  if (actor.role === "Sales Manager" && String(target.manager || "") === String(actor._id) && target.role === "Sales Representative") return target;
  throw httpError(403, "You can assign tasks only to yourself or your direct reports");
}
async function validateLinks(input, actor) {
  let lead = null;
  if (input.lead) {
    if (!mongoose.isValidObjectId(input.lead)) throw httpError(400, "Invalid lead ID");
    lead = await Lead.findOne({ _id: input.lead, isArchived: false });
    if (!lead) throw httpError(400, "Lead does not exist or is archived");
    if (actor.role !== "Admin") {
      const scope = await salesScope(actor);
      const allowed = Array.isArray(scope.$in) ? scope.$in.some((id) => String(id) === String(lead.assignedTo)) : String(scope) === String(lead.assignedTo);
      if (!allowed) throw httpError(403, "You cannot link a task to this lead");
    }
  }
  const companyId = input.company || lead?.company;
  if (input.company && lead && String(input.company) !== String(lead.company)) throw httpError(400, "Task company must match the linked lead's company");
  if (companyId) {
    const company = await Company.findOne({ _id: companyId, isArchived: false });
    if (!company) throw httpError(400, "Company does not exist or is archived");
    if (actor.role !== "Admin") {
      const scope = await salesScope(actor);
      const allowed = Array.isArray(scope.$in) ? scope.$in.some((id) => String(id) === String(company.assignedTo)) : String(scope) === String(company.assignedTo);
      if (!allowed) throw httpError(403, "You cannot link a task to this company");
    }
  }
  return { lead, company: companyId || null };
}
async function notifyAssignee(task, actor, previousAssignee = null) {
  if (String(task.assignedTo) === String(actor._id) || String(task.assignedTo) === String(previousAssignee || "")) return;
  await createNotification({
    recipient: task.assignedTo, type: "TASK_ASSIGNED", title: "Task assigned to you",
    message: `You were assigned: ${task.title}`, entityType: "Task", entityId: task._id,
    payload: { taskId: String(task._id), dueDate: task.dueDate },
    dedupeKey: `task-assigned:${task._id}:${task.assignmentVersion || 1}`
  });
}
export async function createTask(input, actor) {
  const target = await assertAssignment(input.assignedTo, actor);
  const links = await validateLinks(input, actor);
  if (input.dueDate <= new Date()) throw httpError(400, "Due date must be in the future");
  const task = await Task.create({
    ...input, ...links, assignedTo: target._id, assignmentVersion: 1, createdBy: actor._id, updatedBy: actor._id
  });
  await notifyAssignee(task, actor);
  await notifyDueSoon(task);
  return serializeTask(task);
}
async function findTask(id, actor) {
  checkId(id);
  const task = await Task.findOne({ _id: id, isArchived: false, ...(await taskScope(actor)) });
  if (!task) throw httpError(404, "Task not found");
  return task;
}
export async function listAssignableUsers(actor) {
  let filter = { isActive: true, role: { $in: ["Sales Manager", "Sales Representative", "Marketing Manager"] } };
  if (actor.role === "Admin") filter = { isActive: true };
  else if (actor.role === "Sales Manager") filter = { ...filter, $or: [{ _id: actor._id }, { manager: actor._id, role: "Sales Representative" }] };
  else filter = { _id: actor._id, isActive: true };
  const users = await User.find(filter).select("_id name email role").sort({ name: 1 }).limit(200).lean();
  return users.map((user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role }));
}
export async function listTasks(actor, query) {
  const filter = { isArchived: false, ...(await taskScope(actor)) };
  if (query.assignedTo) {
    if (actor.role !== "Admin" && String(query.assignedTo) !== String(actor._id)) {
      const scope = await taskScope(actor);
      const ids = scope.assignedTo?.$in || [];
      if (!ids.some((id) => String(id) === query.assignedTo)) throw httpError(403, "Assignee is outside your task scope");
    }
    filter.assignedTo = query.assignedTo;
  }
  if (query.status === "Overdue") filter.status = { $nin: ["Completed", "Cancelled"] };
  else if (query.status) filter.status = query.status;
  const dueDateFilter = {};
  if (query.status === "Overdue") dueDateFilter.$lt = new Date();
  if (query.dueAfter) dueDateFilter.$gte = query.dueAfter;
  if (query.dueBefore) dueDateFilter.$lte = query.dueBefore;
  if (Object.keys(dueDateFilter).length) filter.dueDate = dueDateFilter;
  const [items, total] = await Promise.all([
    Task.find(filter).sort({ dueDate: 1, _id: 1 }).skip((query.page - 1) * query.limit).limit(query.limit)
      .populate("assignedTo", "name email role").populate("createdBy", "name").populate("company", "name").populate("lead", "name stage").lean(),
    Task.countDocuments(filter)
  ]);
  return { items: items.map(serializeTask), pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function getTask(id, actor) { return serializeTask(await findTask(id, actor)); }
export async function updateTask(id, input, actor) {
  const task = await findTask(id, actor);
  if (String(task.createdBy) !== String(actor._id) && String(task.assignedTo) !== String(actor._id) && actor.role !== "Admin" && actor.role !== "Sales Manager") throw httpError(403, "You cannot update this task");
  const previousAssignee = task.assignedTo;
  if (input.assignedTo) {
    const target = await assertAssignment(input.assignedTo, actor);
    if (String(target._id) !== String(task.assignedTo)) task.assignmentVersion = (task.assignmentVersion || 0) + 1;
    task.assignedTo = target._id;
  }
  const links = await validateLinks({ ...input, company: input.company === undefined ? task.company : input.company, lead: input.lead === undefined ? task.lead : input.lead }, actor);
  Object.assign(task, { ...input, ...links, updatedBy: actor._id });
  await task.save();
  if (String(previousAssignee) !== String(task.assignedTo)) await notifyAssignee(task, actor, previousAssignee);
  await notifyDueSoon(task);
  return serializeTask(task);
}
export async function updateTaskStatus(id, status, actor) {
  if (!TASK_STATUSES.includes(status)) throw httpError(400, "Invalid task status");
  const task = await findTask(id, actor);
  if (String(task.assignedTo) !== String(actor._id) && String(task.createdBy) !== String(actor._id) && actor.role !== "Admin" && actor.role !== "Sales Manager") throw httpError(403, "You cannot change this task status");
  if (task.status === "Completed" || task.status === "Cancelled") throw httpError(409, "Closed tasks cannot change status");
  task.status = status;
  task.completedAt = status === "Completed" ? new Date() : null;
  task.cancelledAt = status === "Cancelled" ? new Date() : null;
  task.updatedBy = actor._id;
  await task.save();
  return serializeTask(task);
}
export async function archiveTask(id, actor) {
  const task = await findTask(id, actor);
  if (String(task.createdBy) !== String(actor._id) && actor.role !== "Admin" && actor.role !== "Sales Manager") throw httpError(403, "Only the creator, a manager, or an Admin can archive this task");
  task.isArchived = true; task.updatedBy = actor._id; await task.save();
  return { id: String(task._id) };
}
export async function notifyDueSoon(task) {
  const now = new Date();
  const due = new Date(task.dueDate);
  if (["Completed", "Cancelled"].includes(task.status) || due <= now || due.getTime() - now.getTime() > 24 * 60 * 60 * 1000) return null;
  const notification = await createNotification({
    recipient: task.assignedTo, type: "TASK_DUE_SOON", title: "Task due soon",
    message: `“${task.title}” is due within 24 hours.`, entityType: "Task", entityId: task._id,
    payload: { taskId: String(task._id), dueDate: due },
    dedupeKey: `task-due-soon:${task._id}:${due.getTime()}`
  });
  // Record the due date after notification persistence. A restart or retry can safely repair this marker.
  await Task.updateOne({ _id: task._id, dueDate: due, $or: [{ dueSoonReminderFor: null }, { dueSoonReminderFor: { $ne: due } }] }, { $set: { dueSoonReminderFor: due } });
  return notification;
}
export async function runDueTaskReminders() {
  const now = new Date(), until = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tasks = await Task.find({ isArchived: false, status: { $nin: ["Completed", "Cancelled"] }, dueDate: { $gt: now, $lte: until }, $expr: { $ne: ["$dueSoonReminderFor", "$dueDate"] } }).sort({ dueDate: 1 }).limit(500).select("_id title assignedTo dueDate status");
  for (const task of tasks) await notifyDueSoon(task);
  return tasks.length;
}
