import mongoose from "mongoose";
import { notificationQuerySchema, taskIdSchema } from "../validators/task.schemas.js";
import * as service from "../services/notification.service.js";
import { httpError } from "../utils/httpError.js";
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400, result.error.issues.map((issue) => issue.message).join(", "));
  return result.data;
}
export async function list(req, res) {
  const query = parse(notificationQuerySchema, req.query);
  res.json({ success: true, data: await service.listNotifications(req.user._id, { ...query, unreadOnly: query.unreadOnly === "true" }) });
}
export async function read(req, res) {
  const { id } = parse(taskIdSchema, req.params);
  const notification = await service.markNotificationRead(id, req.user._id);
  if (!notification) throw httpError(404, "Notification not found");
  res.json({ success: true, data: { notification } });
}
export async function readAll(req, res) {
  res.json({ success: true, data: await service.markAllNotificationsRead(req.user._id) });
}
