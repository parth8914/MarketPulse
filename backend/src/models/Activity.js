import mongoose from "mongoose";

export const ACTIVITY_EVENT_TYPES = [
  "HOMEPAGE_VISIT", "PRODUCT_PAGE_VISIT", "PRICING_PAGE_VISIT",
  "BROCHURE_DOWNLOAD", "CONTACT_FORM_SUBMISSION", "WEBSITE_VISIT"
];
const activitySchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  visitorSession: { type: mongoose.Schema.Types.ObjectId, ref: "VisitorSession", required: true, index: true },
  eventId: { type: String, required: true, minlength: 16, maxlength: 100 },
  eventType: { type: String, enum: ACTIVITY_EVENT_TYPES, required: true },
  pagePath: { type: String, required: true, maxlength: 500 },
  metadata: {
    productCode: { type: String, maxlength: 80, default: null },
    assetCode: { type: String, maxlength: 80, default: null },
    formCode: { type: String, maxlength: 80, default: null }
  },
  occurredAt: { type: Date, required: true, default: Date.now },
  scoreWeight: { type: Number, required: true, min: 0, max: 30 }
}, { timestamps: true, strict: "throw" });

activitySchema.index({ visitorSession: 1, eventId: 1 }, { unique: true });
activitySchema.index({ company: 1, occurredAt: -1 });
activitySchema.index({ company: 1, eventType: 1, occurredAt: -1 });
activitySchema.index({ company: 1, visitorSession: 1, occurredAt: -1 });
export default mongoose.model("Activity", activitySchema);
