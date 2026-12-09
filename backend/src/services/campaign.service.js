import mongoose from "mongoose";
import Campaign, { CAMPAIGN_STATUSES } from "../models/Campaign.js";
import CampaignAccount from "../models/CampaignAccount.js";
import Company from "../models/Company.js";
import Lead from "../models/Lead.js";
import { httpError } from "../utils/httpError.js";
import { findAudience, snapshotAudience } from "./campaign-audience.service.js";
import { createNotification } from "./notification.service.js";

const canManage = (user) => ["Admin", "Marketing Manager"].includes(user.role);
function assertManager(user) {
  if (!canManage(user)) throw httpError(403, "Only Admins and Marketing Managers can manage campaigns");
}
function asDate(value, endOfDay = false) { const date = new Date(value + "T00:00:00.000Z"); if (endOfDay) date.setUTCHours(23, 59, 59, 999); return date; }
function validateStatus(status, startDate, endDate) {
  if (!CAMPAIGN_STATUSES.includes(status)) throw httpError(400, "Invalid campaign status");
  const now = new Date();
  if (status === "Active" && (startDate > now || endDate < now)) {
    throw httpError(400, "An Active campaign must include today's date");
  }
  if (status === "Completed" && endDate > now) {
    throw httpError(400, "A campaign cannot be Completed before its end date");
  }
}
async function getCampaignOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid campaign ID");
  const campaign = await Campaign.findById(id);
  if (!campaign) throw httpError(404, "Campaign not found");
  return campaign;
}
export async function previewAudience(criteria, selectedCompanyIds) {
  const companies = await findAudience(criteria, selectedCompanyIds);
  return { count: companies.length, companies };
}
export async function createCampaign(input, user) {
  assertManager(user);
  const startDate = asDate(input.startDate), endDate = asDate(input.endDate, true);
  validateStatus(input.status, startDate, endDate);
  const campaign = await Campaign.create({
    name: input.name, description: input.description, startDate, endDate,
    status: input.status, audienceCriteria: input.audienceCriteria, targetCount: input.targetCount ?? 0,
    createdBy: user._id, updatedBy: user._id
  });
  try {
    await snapshotAudience({ campaign, criteria: input.audienceCriteria, selectedCompanyIds: input.selectedCompanyIds, CampaignAccount });
  } catch (error) {
    await Campaign.deleteOne({ _id: campaign._id });
    throw error;
  }
  await notifyCampaignTarget(campaign);
  return campaign;
}
export async function listCampaigns(user) {
  assertManager(user);
  const items = await Campaign.find({}).sort({ createdAt: -1 }).populate("createdBy", "name email").lean();
  return { items };
}
export async function getCampaignDetails(id, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  const accounts = await CampaignAccount.find({ campaign: id }).sort({ addedAt: 1 })
    .populate("company", "name industry location size intentScore intentLevel isArchived")
    .populate("conversionLead", "name stage createdAt").lean();
  const performance = await campaignPerformance(id);
  return { campaign: campaign.toObject(), accounts, performance };
}
export async function updateCampaign(id, input, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status !== "Draft") throw httpError(409, "Only Draft campaigns can be edited");
  const startDate = input.startDate ? asDate(input.startDate) : campaign.startDate;
  const endDate = input.endDate ? asDate(input.endDate, true) : campaign.endDate;
  if (startDate > endDate) throw httpError(400, "endDate must be on or after startDate");
  const status = input.status ?? campaign.status;
  validateStatus(status, startDate, endDate);
  Object.assign(campaign, { ...input, startDate, endDate, updatedBy: user._id });
  await campaign.save();
  if (input.audienceCriteria) {
    await CampaignAccount.deleteMany({ campaign: id });
    await snapshotAudience({ campaign, criteria: campaign.audienceCriteria, CampaignAccount });
  }
  await notifyCampaignTarget(campaign);
  return campaign;
}
export async function deleteCampaign(id, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status !== "Draft") throw httpError(409, "Only Draft campaigns can be deleted");
  await CampaignAccount.deleteMany({ campaign: id });
  await campaign.deleteOne();
  return { id };
}
export async function refreshAudience(id, input, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status !== "Draft") throw httpError(409, "Audience snapshots can only be refreshed while Draft");
  if (input?.audienceCriteria) campaign.audienceCriteria = input.audienceCriteria;
  await CampaignAccount.deleteMany({ campaign: id });
  const result = await snapshotAudience({ campaign, criteria: campaign.audienceCriteria, selectedCompanyIds: input?.selectedCompanyIds, CampaignAccount });
  campaign.updatedBy = user._id;
  await campaign.save();
  await notifyCampaignTarget(campaign);
  return { campaign, audience: result };
}
export async function addCampaignCompany(id, companyId, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status !== "Draft") throw httpError(409, "Companies can only be selected while Draft");
  if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID");
  const company = await Company.findOne({
    _id: companyId, isArchived: false,
    intentScore: { $gte: campaign.audienceCriteria.minimumIntentScore ?? 0 },
    ...(campaign.audienceCriteria.industry ? { industry: campaign.audienceCriteria.industry } : {}),
    ...(campaign.audienceCriteria.location ? { location: campaign.audienceCriteria.location } : {}),
    ...(campaign.audienceCriteria.size ? { size: campaign.audienceCriteria.size } : {})
  }).select("_id name industry location size intentScore intentLevel").lean();
  if (!company) throw httpError(400, "Company is not eligible for this campaign audience");
  try {
    await CampaignAccount.create({ campaign: id, company: companyId, source: "manual_selection", snapshot: {
      name: company.name, industry: company.industry, location: company.location, size: company.size,
      intentScore: company.intentScore, intentLevel: company.intentLevel
    }});
  } catch (error) {
    if (error.code === 11000) throw httpError(409, "Company is already a member of this campaign");
    throw error;
  }
  campaign.audienceCount = await CampaignAccount.countDocuments({ campaign: id });
  campaign.audienceSnapshotAt = new Date();
  campaign.updatedBy = user._id;
  await campaign.save();
  await notifyCampaignTarget(campaign);
  return { campaignAccount: await CampaignAccount.findOne({ campaign: id, company: companyId }).lean() };
}
export async function removeCampaignCompany(id, companyId, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status !== "Draft") throw httpError(409, "Companies can only be removed while Draft");
  await CampaignAccount.deleteOne({ campaign: id, company: companyId });
  campaign.audienceCount = await CampaignAccount.countDocuments({ campaign: id });
  campaign.audienceSnapshotAt = new Date();
  campaign.updatedBy = user._id;
  await campaign.save();
  return { audienceCount: campaign.audienceCount };
}
export async function recordCampaignConversion(id, companyId, leadId, user) {
  assertManager(user);
  const campaign = await getCampaignOr404(id);
  if (campaign.status === "Draft") throw httpError(409, "Conversions cannot be attributed to a Draft campaign");
  const membership = await CampaignAccount.findOne({ campaign: id, company: companyId });
  if (!membership) throw httpError(404, "Company is not a member of this campaign");
  const lead = await Lead.findOne({ _id: leadId, company: companyId, isArchived: false });
  if (!lead) throw httpError(400, "Lead must belong to the campaign company");
  if (lead.stage !== "Converted") throw httpError(400, "Only Converted leads can be attributed");
  if (lead.createdAt < membership.addedAt || lead.createdAt < campaign.startDate || lead.createdAt > campaign.endDate) {
    throw httpError(400, "Lead creation must fall within the campaign membership and campaign date window");
  }
  if (membership.conversionLead && String(membership.conversionLead) !== String(leadId)) {
    throw httpError(409, "A company can have only one attributed conversion per campaign");
  }
  membership.conversionLead = leadId;
  membership.convertedAt = new Date();
  await membership.save();
  return membership;
}
export async function campaignPerformance(id) {
  const campaign = await Campaign.findById(id).select("endDate").lean();
  const accounts = await CampaignAccount.find({ campaign: id }).select("company addedAt conversionLead").lean();
  const targeted = accounts.length;
  const companyIds = accounts.map((item) => item.company);
  let enquiries = 0;
  if (companyIds.length) {
    const clauses = accounts.map((item) => ({ company: item.company, createdAt: { $gte: item.addedAt, $lte: campaign.endDate } }));
    enquiries = await Lead.countDocuments({ isArchived: false, $or: clauses });
  }
  const converted = accounts.filter((item) => item.conversionLead).length;
  return {
    targetedCompanies: targeted,
    enquiries,
    convertedCompanies: converted,
    conversionRate: targeted ? Number((converted / targeted * 100).toFixed(2)) : 0
  };
}

async function notifyCampaignTarget(campaign) {
  if (!campaign.targetCount || campaign.audienceCount < campaign.targetCount) return null;
  return createNotification({
    recipient: campaign.createdBy, type: "CAMPAIGN_TARGET_REACHED",
    title: "Campaign target reached",
    message: `${campaign.name} reached its target of ${campaign.targetCount} companies.`,
    entityType: "Campaign", entityId: campaign._id,
    payload: { campaignId: String(campaign._id), targetCount: campaign.targetCount, audienceCount: campaign.audienceCount },
    dedupeKey: `campaign-target:${campaign._id}:${campaign.targetCount}`
  });
}
