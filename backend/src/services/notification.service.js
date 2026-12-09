import Notification from "../models/Notification.js";
import { getSocketServer } from "../realtime/socket.js";

export async function createNotification(input) {
  // MongoDB's unique dedupeKey is the idempotency boundary across workers.
  let notification;
  let created = false;
  try {
    notification = await Notification.create(input);
    created = true;
  } catch (error) {
    if (error.code !== 11000) throw error;
    notification = await Notification.findOne({ dedupeKey: input.dedupeKey });
  }
  // Persist first; Socket.IO is an optimization, never the source of truth.
  if (notification && created) {
    const io = getSocketServer();
    if (io) io.to(`user:${notification.recipient}`).emit("notification:new", notification.toObject());
  }
  return notification;
}

export async function listNotifications(userId, { unreadOnly = false, page = 1, limit = 30 } = {}) {
  const filter = { recipient: userId, ...(unreadOnly ? { readAt: null } : {}) };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, readAt: null })
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, unreadCount };
}

export async function markNotificationRead(id, userId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: userId, readAt: null },
    { $set: { readAt: new Date() } }, { new: true }
  );
  if (notification) return notification;
  return Notification.findOne({ _id: id, recipient: userId });
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany({ recipient: userId, readAt: null }, { $set: { readAt: new Date() } });
  return { modifiedCount: result.modifiedCount };
}
