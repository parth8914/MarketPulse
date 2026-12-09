import Notification from "../models/Notification.js";
import { getSocketServer } from "../realtime/socket.js";

export async function createNotification(input) {
  // The unique dedupe key is the cross-process idempotency boundary.
  let notification;
  let created = false;
  try {
    notification = await Notification.findOneAndUpdate(
      { dedupeKey: input.dedupeKey },
      { $setOnInsert: input },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    created = notification.createdAt?.getTime() === notification.updatedAt?.getTime();
  } catch (error) {
    if (error.code !== 11000) throw error;
    notification = await Notification.findOne({ dedupeKey: input.dedupeKey });
  }
  // Emit only after MongoDB has acknowledged persistence. Clients cannot pick rooms.
  if (notification) {
    const io = getSocketServer();
    if (io && created) io.to(`user:${notification.recipient}`).emit("notification:new", notification.toObject());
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
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (notification) return notification;
  const existing = await Notification.findOne({ _id: id, recipient: userId });
  return existing || null;
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany({ recipient: userId, readAt: null }, { $set: { readAt: new Date() } });
  return { modifiedCount: result.modifiedCount };
}
