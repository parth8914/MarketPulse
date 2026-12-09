import Company from "../models/Company.js";
import Lead, { LEAD_STAGES } from "../models/Lead.js";
import Campaign from "../models/Campaign.js";
import CampaignAccount from "../models/CampaignAccount.js";
import { salesScope } from "./crm-access.service.js";
import { httpError } from "../utils/httpError.js";

const MAX_TIME_MS = 5000;
const OPEN_STAGES = LEAD_STAGES.filter((stage) => !["Converted", "Lost"].includes(stage));
const SALES_ROLES = ["Admin", "Sales Manager", "Sales Representative"];
const MARKETING_ROLES = ["Admin", "Marketing Manager"];

export function analyticsCapabilities(role) {
  return {
    salesAnalytics: SALES_ROLES.includes(role),
    marketingAnalytics: MARKETING_ROLES.includes(role)
  };
}

function dateInTimezone(date, timezone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addCalendarDays(dateString, amount) {
  const date = new Date(dateString + "T00:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function zonedMidnightToUtc(dateString, timezone) {
  const [year, month, day] = dateString.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(guess)).map((part) => [part.type, part.value]));
    const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour), Number(parts.minute), Number(parts.second));
    const adjustment = target - represented;
    guess += adjustment;
    if (adjustment === 0) break;
  }
  return new Date(guess);
}

export function resolveDateRange(query = {}, now = new Date()) {
  const timezone = query.timezone || "UTC";
  const today = dateInTimezone(now, timezone);
  const defaultFromDate = new Date(today + "T00:00:00.000Z");
  defaultFromDate.setUTCDate(1);
  defaultFromDate.setUTCMonth(defaultFromDate.getUTCMonth() - 11);
  const from = query.from || defaultFromDate.toISOString().slice(0, 10);
  const to = query.to || today;
  if (from > to) throw httpError(400, "from must be on or before to");
  if ((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000 > 730) {
    throw httpError(400, "Date range cannot exceed 731 calendar days");
  }
  const startAt = zonedMidnightToUtc(from, timezone);
  const endExclusive = zonedMidnightToUtc(addCalendarDays(to, 1), timezone);
  return { from, to, timezone, startAt, endExclusive, endAt: new Date(endExclusive.getTime() - 1) };
}

function aggregate(model, pipeline) {
  return model.aggregate(pipeline).option({ maxTimeMS: MAX_TIME_MS, allowDiskUse: false }).exec();
}

function leadMatch(scope, range) {
  return {
    isArchived: false,
    createdAt: { $gte: range.startAt, $lt: range.endExclusive },
    ...(scope === undefined ? {} : { assignedTo: scope })
  };
}

function companyMatch(scope) {
  return { isArchived: false, ...(scope === undefined ? {} : { assignedTo: scope }) };
}

function monthKeys(from, to) {
  const cursor = new Date(from.slice(0, 7) + "-01T00:00:00.000Z");
  const last = new Date(to.slice(0, 7) + "-01T00:00:00.000Z");
  const keys = [];
  while (cursor <= last && keys.length < 25) {
    keys.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return keys;
}

function emptyLeadStages() {
  return LEAD_STAGES.map((stage) => ({ status: stage, count: 0 }));
}

export async function getDashboardAnalytics(user, query = {}) {
  const capabilities = analyticsCapabilities(user.role);
  if (!capabilities.salesAnalytics && !capabilities.marketingAnalytics) {
    throw httpError(403, "You do not have permission to view analytics");
  }
  const range = resolveDateRange(query);
  let assignedScope;
  if (["Sales Manager", "Sales Representative"].includes(user.role)) {
    assignedScope = await salesScope(user);
  }
  const cFilter = companyMatch(assignedScope);
  const lFilter = leadMatch(assignedScope, range);

  const companyTasks = [
    Company.countDocuments(cFilter),
    Company.countDocuments({ ...cFilter, intentScore: { $gte: 70 } }),
    aggregate(Company, [
      { $match: cFilter },
      { $group: { _id: "$industry", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 20 }
    ]),
    aggregate(Company, [
      { $match: { ...cFilter, intentScore: { $gte: 70 } } },
      { $project: { name: 1, industry: 1, location: 1, size: 1, intentScore: 1, intentLevel: 1, assignedTo: 1 } },
      { $sort: { intentScore: -1, name: 1 } },
      { $limit: 10 }
    ])
  ];

  const salesTasks = capabilities.salesAnalytics ? [
    aggregate(Lead, [
      { $match: lFilter },
      { $group: {
        _id: null,
        totalLeads: { $sum: 1 },
        convertedLeads: { $sum: { $cond: [{ $eq: ["$stage", "Converted"] }, 1, 0] } },
        openPipeline: { $sum: { $cond: [{ $in: ["$stage", OPEN_STAGES] }, 1, 0] } },
        revenuePipelineValue: { $sum: { $cond: [{ $in: ["$stage", OPEN_STAGES] }, { $ifNull: ["$estimatedValue", 0] }, 0] } }
      } }
    ]),
    aggregate(Lead, [
      { $match: lFilter },
      { $group: { _id: "$stage", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    aggregate(Lead, [
      { $match: lFilter },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: range.timezone } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    aggregate(Lead, [
      { $match: lFilter },
      { $group: {
        _id: "$assignedTo",
        totalLeads: { $sum: 1 },
        convertedLeads: { $sum: { $cond: [{ $eq: ["$stage", "Converted"] }, 1, 0] } },
        openPipeline: { $sum: { $cond: [{ $in: ["$stage", OPEN_STAGES] }, 1, 0] } },
        revenuePipelineValue: { $sum: { $cond: [{ $in: ["$stage", OPEN_STAGES] }, { $ifNull: ["$estimatedValue", 0] }, 0] } }
      } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "owner" } },
      { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, userId: "$_id", name: { $ifNull: ["$owner.name", "Unknown user"] }, totalLeads: 1, convertedLeads: 1, openPipeline: 1, revenuePipelineValue: 1, conversionRate: { $cond: [{ $gt: ["$totalLeads", 0] }, { $multiply: [{ $divide: ["$convertedLeads", "$totalLeads"] }, 100] }, 0] } } },
      { $sort: { convertedLeads: -1, totalLeads: -1, name: 1 } },
      { $limit: 50 }
    ])
  ] : [];

  const marketingTasks = capabilities.marketingAnalytics ? [
    Campaign.countDocuments({ status: "Active", startDate: { $lt: range.endExclusive }, endDate: { $gte: range.startAt } }),
    aggregate(CampaignAccount, [
      { $lookup: { from: "campaigns", localField: "campaign", foreignField: "_id", as: "campaign" } },
      { $unwind: "$campaign" },
      { $match: { "campaign.startDate": { $lt: range.endExclusive }, "campaign.endDate": { $gte: range.startAt } } },
      { $group: {
        _id: "$campaign._id",
        name: { $first: "$campaign.name" },
        status: { $first: "$campaign.status" },
        targetedCompanies: { $sum: 1 },
        convertedCompanies: { $sum: { $cond: [{ $ne: ["$conversionLead", null] }, 1, 0] } }
      } },
      { $addFields: { conversionRate: { $cond: [{ $gt: ["$targetedCompanies", 0] }, { $multiply: [{ $divide: ["$convertedCompanies", "$targetedCompanies"] }, 100] }, 0] } } },
      { $sort: { targetedCompanies: -1, name: 1 } },
      { $limit: 20 }
    ])
  ] : [];

  const [companyTotal, highIntentTotal, companiesByIndustry, highIntentCompanies] = await Promise.all(companyTasks);
  let sales = null;
  if (capabilities.salesAnalytics) {
    const [summaryRows, stageRows, monthlyRows, salesRepRows] = await Promise.all(salesTasks);
    const summary = summaryRows[0] || { totalLeads: 0, convertedLeads: 0, openPipeline: 0, revenuePipelineValue: 0 };
    const stageMap = new Map(stageRows.map((row) => [row._id, row.count]));
    const monthlyMap = new Map(monthlyRows.map((row) => [row._id, row.count]));
    sales = {
      kpis: {
        totalLeads: summary.totalLeads,
        convertedLeads: summary.convertedLeads,
        conversionRate: summary.totalLeads ? Number((summary.convertedLeads / summary.totalLeads * 100).toFixed(2)) : 0,
        openPipeline: summary.openPipeline,
        revenuePipelineValue: summary.revenuePipelineValue
      },
      leadsByStatus: emptyLeadStages().map((item) => ({ ...item, count: stageMap.get(item.status) || 0 })),
      monthlyLeadGeneration: monthKeys(range.from, range.to).map((month) => ({ month, count: monthlyMap.get(month) || 0 })),
      salesRepresentativePerformance: salesRepRows
    };
  }
  let marketing = null;
  if (capabilities.marketingAnalytics) {
    const [activeCampaigns, campaignPerformance] = await Promise.all(marketingTasks);
    marketing = { kpis: { activeCampaigns }, campaignPerformance };
  }
  return {
    range: { from: range.from, to: range.to, timezone: range.timezone, startAt: range.startAt, endAt: range.endAt },
    permissions: capabilities,
    kpis: {
      totalCompanies: companyTotal,
      highIntentCompanies: highIntentTotal,
      totalLeads: sales?.kpis.totalLeads ?? null,
      convertedLeads: sales?.kpis.convertedLeads ?? null,
      conversionRate: sales?.kpis.conversionRate ?? null,
      openPipeline: sales?.kpis.openPipeline ?? null,
      revenuePipelineValue: sales?.kpis.revenuePipelineValue ?? null,
      activeCampaigns: marketing?.kpis.activeCampaigns ?? null
    },
    charts: {
      companiesByIndustry,
      highIntentCompanies,
      leadsByStatus: sales?.leadsByStatus ?? null,
      monthlyLeadGeneration: sales?.monthlyLeadGeneration ?? null,
      salesRepresentativePerformance: sales?.salesRepresentativePerformance ?? null,
      campaignPerformance: marketing?.campaignPerformance ?? null
    }
  };
}
