import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import { httpError } from "../utils/httpError.js";
import { assertCompanyAccess, assertEligibleAssignee, salesScope } from "./crm-access.service.js";

function checkId(id) { if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid contact ID"); }
function escapeRegex(value) { const slash=String.fromCharCode(92), special=".*+?^"+"$"+"{}()|[]"; return [...value].map(c=>special.includes(c)||c===slash?slash+c:c).join(""); }
async function contactFilter(user) {
  if (user.role === "Admin") return { isArchived: false };
  const scope = await salesScope(user);
  return { isArchived: false, assignedTo: scope };
}
export async function listContacts(user, query) {
  const filter = await contactFilter(user);
  if (query.company) { await assertCompanyAccess(query.company,user); filter.company=query.company; }
  if (query.search) { const r=new RegExp(escapeRegex(query.search),"i"); filter.$or=[{firstName:r},{lastName:r},{email:r},{designation:r}]; }
  const {page,limit}=query, sort={[query.sortBy]:query.sortOrder==="asc"?1:-1,_id:1};
  const [items,total]=await Promise.all([
    Contact.find(filter).sort(sort).skip((page-1)*limit).limit(limit).populate("company","name industry location").populate("assignedTo","name email role").lean(),
    Contact.countDocuments(filter)
  ]);
  return {items,pagination:{page,limit,total,totalPages:Math.ceil(total/limit),hasNextPage:page*limit<total,hasPreviousPage:page>1}};
}
export async function getContact(id,user) {
  checkId(id); const filter=await contactFilter(user);
  const item=await Contact.findOne({_id:id,...filter}).populate("company","name industry location").populate("assignedTo","name email role");
  if(!item) throw httpError(404,"Contact not found"); return item;
}
export async function createContact(input,user) {
  if(!["Admin","Sales Manager","Sales Representative"].includes(user.role)) throw httpError(403,"You cannot create contacts");
  const company=await assertCompanyAccess(input.company,user);
  const assignedTo=input.assignedTo||company.assignedTo;
  await assertEligibleAssignee(assignedTo,user);
  const { company: _company, ...data } = input;
  return Contact.create({...data,company:company._id,email:input.email||null,assignedTo,createdBy:user._id});
}
export async function updateContact(id,input,user) {
  checkId(id); if(user.role==="Marketing Manager") throw httpError(403,"Marketing Managers have read-only access");
  const filter=await contactFilter(user);
  const contact=await Contact.findOne({_id:id,...filter}); if(!contact) throw httpError(404,"Contact not found");
  Object.assign(contact,input); await contact.save(); return contact;
}
export async function archiveContact(id,user) {
  checkId(id); if(!["Admin","Sales Manager"].includes(user.role)) throw httpError(403,"Only Admins and Sales Managers can archive contacts");
  const filter=await contactFilter(user);
  const contact=await Contact.findOne({_id:id,...filter}); if(!contact) throw httpError(404,"Contact not found");
  contact.isArchived=true;contact.archivedAt=new Date();contact.archivedBy=user._id;await contact.save();return contact;
}
