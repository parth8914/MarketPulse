import { contactCreateSchema, contactUpdateSchema, contactQuerySchema, idSchema } from "../validators/contact.schemas.js";
import { listContacts, getContact, createContact, updateContact, archiveContact } from "../services/contact.service.js";
import { httpError } from "../utils/httpError.js";
function parse(schema,value){const r=schema.safeParse(value);if(!r.success)throw httpError(400,r.error.issues.map(x=>x.message).join(", "));return r.data;}
export async function listContactsController(req,res){res.json({success:true,data:await listContacts(req.user,parse(contactQuerySchema,req.query))});}
export async function createContactController(req,res){const contact=await createContact(parse(contactCreateSchema,req.body),req.user);res.status(201).json({success:true,data:{contact}});}
export async function getContactController(req,res){const {id}=parse(idSchema,req.params);res.json({success:true,data:{contact:await getContact(id,req.user)}});}
export async function updateContactController(req,res){const {id}=parse(idSchema,req.params);const contact=await updateContact(id,parse(contactUpdateSchema,req.body),req.user);res.json({success:true,data:{contact}});}
export async function archiveContactController(req,res){const {id}=parse(idSchema,req.params);const contact=await archiveContact(id,req.user);res.json({success:true,message:"Contact archived; historical references remain intact",data:{contact}});}
