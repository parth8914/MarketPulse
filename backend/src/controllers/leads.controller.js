import { leadCreateSchema, leadUpdateSchema, leadStageSchema, leadAssignmentSchema, leadQuerySchema, idSchema } from "../validators/lead.schemas.js";
import { listLeads, getLead, createLead, updateLead, assignLead, transitionLead, archiveLead } from "../services/lead.service.js";
import { httpError } from "../utils/httpError.js";
function parse(schema,value){const r=schema.safeParse(value);if(!r.success)throw httpError(400,r.error.issues.map(x=>x.message).join(", "));return r.data;}
export async function listLeadsController(req,res){res.json({success:true,data:await listLeads(req.user,parse(leadQuerySchema,req.query))});}
export async function createLeadController(req,res){const lead=await createLead(parse(leadCreateSchema,req.body),req.user);res.status(201).json({success:true,data:{lead}});}
export async function getLeadController(req,res){const {id}=parse(idSchema,req.params);res.json({success:true,data:{lead:await getLead(id,req.user)}});}
export async function updateLeadController(req,res){const {id}=parse(idSchema,req.params);const lead=await updateLead(id,parse(leadUpdateSchema,req.body),req.user);res.json({success:true,data:{lead}});}
export async function assignLeadController(req,res){const {id}=parse(idSchema,req.params);const body=parse(leadAssignmentSchema,req.body);const lead=await assignLead(id,body.assignedTo,req.user,body.details);res.json({success:true,data:{lead}});}
export async function transitionLeadController(req,res){const {id}=parse(idSchema,req.params);const body=parse(leadStageSchema,req.body);const lead=await transitionLead(id,body.stage,req.user,body.details);res.json({success:true,data:{lead}});}
export async function archiveLeadController(req,res){const {id}=parse(idSchema,req.params);const lead=await archiveLead(id,req.user);res.json({success:true,message:"Lead archived; history retained",data:{lead}});}
export async function leadHistoryController(req,res){const {id}=parse(idSchema,req.params);const lead=await getLead(id,req.user);res.json({success:true,data:{history:lead.history}});}
