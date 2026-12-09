import mongoose from "mongoose";

export const TASK_STATUSES = ["Pending", "In Progress", "Completed", "Cancelled"];
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null, index: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },
  dueDate: { type: Date, required: true, index: true },
  status: { type: String, enum: TASK_STATUSES, default: "Pending", required: true, index: true },
  completedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
  dueSoonReminderFor: { type: Date, default: null },
  assignmentVersion: { type: Number, min: 0, default: 0 },
  isArchived: { type: Boolean, default: false, index: true }
}, { timestamps: true, optimisticConcurrency: true });
taskSchema.index({ assignedTo: 1, isArchived: 1, dueDate: 1, status: 1 });
taskSchema.index({ isArchived: 1, dueDate: 1, status: 1 });
taskSchema.virtual("isOverdue").get(function () {
  return !["Completed", "Cancelled"].includes(this.status) && this.dueDate < new Date();
});
export default mongoose.model("Task", taskSchema);
