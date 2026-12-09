import mongoose from "mongoose";

export const NOTIFICATION_TYPES = [
  "HIGH_INTENT_COMPANY", "LEAD_ASSIGNED", "TASK_ASSIGNED", "TASK_DUE_SOON",
  "LEAD_STATUS_CHANGED", "CAMPAIGN_TARGET_REACHED"
];
const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  entityType: { type: String, enum: ["Company", "Lead", "Task", "Campaign"], default: null },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  dedupeKey: { type: String, required: true, maxlength: 240 },
  readAt: { type: Date, default: null, index: true }
}, { timestamps: true });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true });
export default mongoose.model("Notification", notificationSchema);
