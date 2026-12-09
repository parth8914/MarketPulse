import mongoose from "mongoose";

export const CAMPAIGN_STATUSES = ["Draft", "Active", "Completed"];
const audienceSchema = new mongoose.Schema({
  industry: { type: String, trim: true, maxlength: 100, default: null },
  location: { type: String, trim: true, maxlength: 160, default: null },
  size: { type: String, enum: ["Small", "Medium", "Large"], default: null },
  minimumIntentScore: { type: Number, min: 0, max: 100, default: 0 }
}, { _id: false });

const campaignSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: CAMPAIGN_STATUSES, default: "Draft", required: true, index: true },
  audienceCriteria: { type: audienceSchema, required: true },
  audienceSnapshotAt: { type: Date, default: null },
  audienceCount: { type: Number, min: 0, default: 0 },
  targetCount: { type: Number, min: 0, max: 1000000, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, optimisticConcurrency: true });

campaignSchema.index({ status: 1, startDate: 1, endDate: 1 });
campaignSchema.index({ startDate: 1, endDate: 1 });
campaignSchema.index({ createdBy: 1, createdAt: -1 });
export default mongoose.model("Campaign", campaignSchema);
