import { campaignCreateSchema, campaignUpdateSchema, campaignIdSchema, campaignCompanySchema, campaignLeadSchema, audiencePreviewSchema } from "../validators/campaign.schemas.js";
import * as service from "../services/campaign.service.js";
import { httpError } from "../utils/httpError.js";

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400, result.error.issues.map((issue) => issue.message).join(", "));
  return result.data;
}
export async function list(req,res){ res.json({success:true,data:await service.listCampaigns(req.user)}); }
export async function create(req,res){ const input=parse(campaignCreateSchema,req.body); res.status(201).json({success:true,data:{campaign:await service.createCampaign(input,req.user)}}); }
export async function preview(req,res){ const input=parse(audiencePreviewSchema,req.body); res.json({success:true,data:await service.previewAudience(input.audienceCriteria,input.selectedCompanyIds)}); }
export async function detail(req,res){ const {id}=parse(campaignIdSchema,req.params); res.json({success:true,data:await service.getCampaignDetails(id,req.user)}); }
export async function update(req,res){ const {id}=parse(campaignIdSchema,req.params); const input=parse(campaignUpdateSchema,req.body); res.json({success:true,data:{campaign:await service.updateCampaign(id,input,req.user)}}); }
export async function remove(req,res){ const {id}=parse(campaignIdSchema,req.params); res.json({success:true,data:await service.deleteCampaign(id,req.user)}); }
export async function refresh(req,res){ const {id}=parse(campaignIdSchema,req.params); const input=req.body?.audienceCriteria?parse(audiencePreviewSchema,req.body):{}; res.json({success:true,data:await service.refreshAudience(id,input,req.user)}); }
export async function addCompany(req,res){ const params=parse(campaignCompanySchema,req.params); res.status(201).json({success:true,data:await service.addCampaignCompany(params.id,params.companyId,req.user)}); }
export async function removeCompany(req,res){ const params=parse(campaignCompanySchema,req.params); res.json({success:true,data:await service.removeCampaignCompany(params.id,params.companyId,req.user)}); }
export async function convert(req,res){ const params=parse(campaignCompanySchema,req.params); const {leadId}=parse(campaignLeadSchema,req.body); res.json({success:true,data:{conversion:await service.recordCampaignConversion(params.id,params.companyId,leadId,req.user)}}); }
