import Company from "../models/Company.js";

export function buildAudienceFilter(criteria, selectedCompanyIds) {
  const filter = {
    isArchived: false,
    intentScore: { $gte: criteria.minimumIntentScore ?? 0 }
  };
  if (criteria.industry) filter.industry = criteria.industry;
  if (criteria.location) filter.location = criteria.location;
  if (criteria.size) filter.size = criteria.size;
  if (selectedCompanyIds?.length) filter._id = { $in: selectedCompanyIds };
  return filter;
}

export async function findAudience(criteria, selectedCompanyIds) {
  return Company.find(buildAudienceFilter(criteria, selectedCompanyIds))
    .select("_id name industry location size intentScore intentLevel")
    .sort({ name: 1, _id: 1 }).lean();
}

export async function snapshotAudience({ campaign, criteria = campaign.audienceCriteria, selectedCompanyIds, source = "audience_snapshot", CampaignAccount }) {
  const companies = await findAudience(criteria, selectedCompanyIds);
  if (companies.length) {
    await CampaignAccount.insertMany(companies.map((company) => ({
      campaign: campaign._id,
      company: company._id,
      source,
      snapshot: {
        name: company.name, industry: company.industry, location: company.location,
        size: company.size, intentScore: company.intentScore, intentLevel: company.intentLevel
      }
    })), { ordered: false }).catch((error) => {
      // Duplicate-key races are harmless; other insert failures must propagate.
      if (error.code !== 11000 && !error.writeErrors?.every((item) => item.code === 11000)) throw error;
    });
  }
  const count = await CampaignAccount.countDocuments({ campaign: campaign._id });
  campaign.audienceCount = count;
  campaign.audienceSnapshotAt = new Date();
  await campaign.save();
  return { count, companies };
}
