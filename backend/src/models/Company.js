import mongoose from "mongoose";

export const COMPANY_SIZES = ["Small", "Medium", "Large"];
export const COMPANY_STATUSES = ["Prospect", "Customer", "Inactive"];

const scoreMetricSchema = new mongoose.Schema({
  count: { type: Number, min: 0, default: 0 },
  points: { type: Number, min: 0, default: 0 }
}, { _id: false });

const intentBreakdownSchema = new mongoose.Schema({
  homepageVisits: { type: scoreMetricSchema, default: () => ({}) },
  productPageVisits: { type: scoreMetricSchema, default: () => ({}) },
  pricingPageVisits: { type: scoreMetricSchema, default: () => ({}) },
  brochureDownloads: { type: scoreMetricSchema, default: () => ({}) },
  contactFormSubmissions: { type: scoreMetricSchema, default: () => ({}) },
  repeatedWebsiteVisits: { type: scoreMetricSchema, default: () => ({}) },
  rawTotal: { type: Number, min: 0, default: 0 },
  cappedPoints: { type: Number, min: 0, default: 0 }
}, { _id: false });

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  website: { type: String, trim: true, maxlength: 2048, default: null },
  websiteTrackingKeyHash: { type: String, select: false, default: null, index: true },
  websiteTrackingKeyRotatedAt: { type: Date, default: null },
  industry: { type: String, required: true, trim: true, maxlength: 100 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  employeeCount: { type: Number, min: 0, max: 100000000, default: null },
  annualRevenue: { type: Number, min: 0, max: 1000000000000000, default: null },
  size: { type: String, enum: COMPANY_SIZES, required: true },
  status: { type: String, enum: COMPANY_STATUSES, default: "Prospect", required: true },
  // Written only by the backend scoring service.
  intentScore: { type: Number, min: 0, max: 100, default: 0, required: true },
  intentLevel: { type: String, enum: ["Low", "Medium", "High"], default: "Low", required: true },
  intentScoreBreakdown: { type: intentBreakdownSchema, default: () => ({}) },
  // Number of persisted Activity rows represented by this score snapshot.
  intentScoringVersion: { type: Number, min: 0, default: 0, required: true },
  intentScoreUpdatedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  isArchived: { type: Boolean, default: false, index: true },
  archivedAt: { type: Date, default: null },
  archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

companySchema.index({ name: "text", industry: 1, location: 1, size: 1, status: 1 });
companySchema.index({ isArchived: 1, createdAt: -1 });
companySchema.index({ isArchived: 1, updatedAt: -1 });
companySchema.index({ assignedTo: 1, isArchived: 1, updatedAt: -1 });
companySchema.index({ isArchived: 1, intentScore: -1 });
companySchema.index({ isArchived: 1, name: 1 });
companySchema.index({ isArchived: 1, industry: 1 });
companySchema.index({ isArchived: 1, location: 1 });
companySchema.index({ isArchived: 1, size: 1 });
companySchema.index({ isArchived: 1, status: 1 });
// Support team-scoped company inventory and high-intent analytics.
companySchema.index({ assignedTo: 1, isArchived: 1, intentScore: -1 });
companySchema.index({ assignedTo: 1, isArchived: 1, industry: 1 });

export default mongoose.model("Company", companySchema);
