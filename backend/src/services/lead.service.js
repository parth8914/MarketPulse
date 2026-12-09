import mongoose from "mongoose";
import Lead from "../models/Lead.js";
import Contact from "../models/Contact.js";
import { httpError } from "../utils/httpError.js";
import { assertCompanyAccess, assertEligibleAssignee, salesScope } from "./crm-access.service.js";
import { LEAD_TRANSITIONS, canTransitionLead } from "./lead-workflow.js";
import { createNotification } from "./notification.service.js";

function checkId(id) { if(!mongoose.isValidObjectId(id)) throw httpError(400,"Invalid lead ID"); }
function escapeRegex(value) { const slash=String.fromCharCode(92), special=".*+?^"+"$"+"{}()|[]"; return [...value].map(c=>special.includes(c)||c===slash?slash+c:c).join(""); }
async function leadFilter(user) {
  if(user.role==="Admin") return {isArchived:false};
  const scope=await salesScope(user); return {isArchived:false,assignedTo:scope};
}
async function findLead(id,user) {
  checkId(id);const filter=await leadFilter(user);
  const lead=await Lead.findOne({_id:id,...filter});
  if(!lead) throw httpError(404,"Lead not found");return lead;
}
async function validateContact(companyId,contactId,user) {
  if(!contactId) return null;
  if(!mongoose.isValidObjectId(contactId)) throw httpError(400,"Invalid contact ID");
  const contact=await Contact.findOne({_id:contactId,company:companyId,isArchived:false});
  if(!contact) throw httpError(400,"Contact must be active and belong to the selected company");
  await assertEligibleAssignee(contact.assignedTo,user);
  return contact;
}
export async function listLeads(user,query) {
  const filter=await leadFilter(user);
  if(query.company){await assertCompanyAccess(query.company,user);filter.company=query.company;}
  if(query.assignedTo){const scope=filter.assignedTo;if(user.role==="Admin")filter.assignedTo=query.assignedTo;else if(Array.isArray(scope?.$in)){if(!scope.$in.some(x=>String(x)===query.assignedTo))throw httpError(403,"Assignee is outside your team");filter.assignedTo=query.assignedTo;}else if(String(scope)!==query.assignedTo)throw httpError(403,"You can view only your assigned leads");}
  if(query.stage)filter.stage=query.stage;
  if(query.search){const r=new RegExp(escapeRegex(query.search),"i");filter.$or=[{name:r},{email:r},{phone:r}];}
  const {page,limit}=query,sort={[query.sortBy]:query.sortOrder==="asc"?1:-1,_id:1};
  const [items,total]=await Promise.all([
    Lead.find(filter).sort(sort).skip((page-1)*limit).limit(limit).populate("company","name industry location").populate("contact","firstName lastName email").populate("assignedTo","name email role").lean(),
    Lead.countDocuments(filter)
  ]);
  return {items,pagination:{page,limit,total,totalPages:Math.ceil(total/limit),hasNextPage:page*limit<total,hasPreviousPage:page>1}};
}
export async function getLead(id,user) {
  const lead=await findLead(id,user);
  return lead.populate([{path:"company",select:"name industry location"},{path:"contact",select:"firstName lastName email phone"},{path:"assignedTo",select:"name email role"},{path:"createdBy",select:"name email"},{path:"history.actor",select:"name email"}]);
}
export async function createLead(input,user) {
  if(!["Admin","Sales Manager","Sales Representative"].includes(user.role))throw httpError(403,"You cannot create leads");
  const company=await assertCompanyAccess(input.company,user);
  const assignedTo=input.assignedTo||company.assignedTo;
  await assertEligibleAssignee(assignedTo,user);
  await validateContact(input.company,input.contact,user);
  const lead=await Lead.create({...input,email:input.email||null,assignedTo,createdBy:user._id,stage:"New",history:[{event:"created",to:"New",actor:user._id,details:"Lead created"},{event:"assigned",from:null,to:String(assignedTo),actor:user._id,details:"Initial lead assignment"}]});
  if(String(assignedTo)!==String(user._id)) await createNotification({recipient:assignedTo,type:"LEAD_ASSIGNED",title:"Lead assigned to you",message:`You were assigned lead: ${lead.name}`,entityType:"Lead",entityId:lead._id,payload:{leadId:String(lead._id)},dedupeKey:`lead-assigned:${lead._id}:${assignedTo}`});
  return lead;
}
export async function updateLead(id,input,user) {
  if(user.role==="Marketing Manager")throw httpError(403,"You cannot update leads");
  const lead=await findLead(id,user);
  if(["Converted","Lost"].includes(lead.stage))throw httpError(409,"Closed leads cannot be edited");
  Object.assign(lead,input);lead.history.push({event:"updated",actor:user._id,details:"Lead details updated"});
  await lead.save();return lead;
}
export async function assignLead(id,assignedTo,user,details) {
  if(!["Admin","Sales Manager"].includes(user.role))throw httpError(403,"Only Admins and Sales Managers can reassign leads");
  const lead=await findLead(id,user);
  if(["Converted","Lost"].includes(lead.stage))throw httpError(409,"Closed leads cannot be reassigned");
  const target=await assertEligibleAssignee(assignedTo,user);
  const previous=String(lead.assignedTo);
  lead.assignedTo=target._id;
  lead.history.push({event:"assigned",from:previous,to:String(target._id),actor:user._id,details:details||"Lead reassigned"});
  await lead.save();
  if(previous!==String(target._id)) await createNotification({recipient:target._id,type:"LEAD_ASSIGNED",title:"Lead assigned to you",message:`You were assigned lead: ${lead.name}`,entityType:"Lead",entityId:lead._id,payload:{leadId:String(lead._id)},dedupeKey:`lead-assigned:${lead._id}:${target._id}:${lead.updatedAt.getTime()}`});
  return lead;
}
export async function transitionLead(id,nextStage,user,details) {
  if(user.role==="Marketing Manager")throw httpError(403,"You cannot change lead stages");
  const lead=await findLead(id,user);
  if(!canTransitionLead(lead.stage,nextStage))throw httpError(409,"Invalid lead-stage transition");
  const previous=lead.stage;lead.stage=nextStage;
  lead.history.push({event:"stage_changed",from:previous,to:nextStage,actor:user._id,details:details||null});
  await lead.save();
  if(String(lead.assignedTo)!==String(user._id)) await createNotification({recipient:lead.assignedTo,type:"LEAD_STATUS_CHANGED",title:"Lead status changed",message:`${lead.name}: ${previous} → ${nextStage}`,entityType:"Lead",entityId:lead._id,payload:{leadId:String(lead._id),from:previous,to:nextStage},dedupeKey:`lead-stage:${lead._id}:${lead.updatedAt.getTime()}`});
  return lead;
}
export async function archiveLead(id,user) {
  if(!["Admin","Sales Manager"].includes(user.role))throw httpError(403,"Only Admins and Sales Managers can archive leads");
  const lead=await findLead(id,user);lead.isArchived=true;lead.archivedAt=new Date();lead.archivedBy=user._id;
  lead.history.push({event:"archived",actor:user._id,details:"Lead archived"});await lead.save();return lead;
}
export { LEAD_TRANSITIONS };
