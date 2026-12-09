import mongoose from "mongoose";

const campaignAccountSchema = new mongoose.Schema({
  campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  addedAt: { type: Date, required: true, default: Date.now },
  source: { type: String, enum: ["audience_snapshot", "manual_selection"], required: true, default: "audience_snapshot" },
  // Immutable facts used to reproduce the audience at selection time.
  snapshot: {
    name: { type: String, required: true },
    industry: { type: String, required: true },
    location: { type: String, required: true },
    size: { type: String, required: true },
    intentScore: { type: Number, required: true, min: 0, max: 100 },
    intentLevel: { type: String, required: true }
  },
  conversionLead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
  convertedAt: { type: Date, default: null }
}, { timestamps: true });

campaignAccountSchema.index({ campaign: 1, company: 1 }, { unique: true });
campaignAccountSchema.index({ campaign: 1, addedAt: 1 });
campaignAccountSchema.index({ campaign: 1, convertedAt: 1 });
export default mongoose.model("CampaignAccount", campaignAccountSchema);
