import mongoose from "mongoose";

export const LEAD_STAGES = ["New", "Contacted", "Qualified", "Proposal", "Negotiation", "Converted", "Lost"];
const leadHistorySchema = new mongoose.Schema({
  event: { type: String, enum: ["created", "stage_changed", "assigned", "updated", "archived"], required: true },
  from: { type: String, default: null },
  to: { type: String, default: null },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  at: { type: Date, default: Date.now, required: true },
  details: { type: String, maxlength: 500, default: null }
}, { _id: true });

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  contact: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", default: null, index: true },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
  phone: { type: String, trim: true, maxlength: 32, default: null },
  stage: { type: String, enum: LEAD_STAGES, default: "New", required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  estimatedValue: { type: Number, min: 0, max: 1000000000000000, default: null },
  expectedCloseDate: { type: Date, default: null },
  notes: { type: String, maxlength: 5000, default: null },
  history: { type: [leadHistorySchema], default: [] },
  isArchived: { type: Boolean, default: false, index: true },
  archivedAt: { type: Date, default: null },
  archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true, optimisticConcurrency: true });

leadSchema.index({ assignedTo: 1, isArchived: 1, stage: 1, updatedAt: -1 });
leadSchema.index({ company: 1, isArchived: 1, stage: 1 });
leadSchema.index({ isArchived: 1, createdAt: -1 });
// Match-first indexes for date-bounded analytics by global or assigned-team scope.
leadSchema.index({ assignedTo: 1, isArchived: 1, createdAt: 1, stage: 1 });
leadSchema.index({ isArchived: 1, createdAt: 1, stage: 1 });

export default mongoose.model("Lead", leadSchema);
