import test from "node:test";
import assert from "node:assert/strict";
import { contactCreateSchema, contactUpdateSchema } from "../src/validators/contact.schemas.js";
import { leadCreateSchema, leadUpdateSchema, leadStageSchema, leadAssignmentSchema } from "../src/validators/lead.schemas.js";

const id="507f1f77bcf86cd799439011";
test("contact schema requires a valid company and rejects relationship edits",()=>{
 assert.equal(contactCreateSchema.safeParse({firstName:"Rahul",lastName:"Sharma",company:id}).success,true);
 assert.equal(contactCreateSchema.safeParse({firstName:"Rahul",lastName:"Sharma",company:"bad"}).success,false);
 assert.equal(contactUpdateSchema.safeParse({company:id}).success,false);
});
test("lead creation requires company and cannot accept client-selected stage/history",()=>{
 assert.equal(leadCreateSchema.safeParse({name:"Rahul Sharma",company:id}).success,true);
 assert.equal(leadCreateSchema.safeParse({name:"Rahul Sharma",company:"bad"}).success,false);
 assert.equal(leadCreateSchema.safeParse({name:"Rahul Sharma",company:id,stage:"Converted"}).success,false);
 assert.equal(leadCreateSchema.safeParse({name:"Rahul Sharma",company:id,history:[]}).success,false);
});
test("stage and assignment endpoints accept only their dedicated fields",()=>{
 assert.equal(leadStageSchema.safeParse({stage:"Qualified"}).success,true);
 assert.equal(leadStageSchema.safeParse({stage:"Won"}).success,false);
 assert.equal(leadAssignmentSchema.safeParse({assignedTo:id}).success,true);
 assert.equal(leadAssignmentSchema.safeParse({assignedTo:"bad"}).success,false);
 assert.equal(leadUpdateSchema.safeParse({assignedTo:id}).success,false);
 assert.equal(leadUpdateSchema.safeParse({company:id}).success,false);
});
