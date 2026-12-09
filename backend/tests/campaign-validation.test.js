import test from "node:test";
import assert from "node:assert/strict";
import { campaignCreateSchema, campaignUpdateSchema, audiencePreviewSchema } from "../src/validators/campaign.schemas.js";

const base = { name:"Technology Lead Generation", startDate:"2026-12-01", endDate:"2026-12-31", status:"Active",
  audienceCriteria:{industry:"Technology",minimumIntentScore:40} };

test("campaign create accepts valid date range and intent audience",()=>{
  assert.equal(campaignCreateSchema.safeParse(base).success,true);
});
test("campaign create rejects reversed and malformed dates",()=>{
  assert.equal(campaignCreateSchema.safeParse({...base,endDate:"2026-11-30"}).success,false);
  assert.equal(campaignCreateSchema.safeParse({...base,startDate:"2026-02-30"}).success,false);
});
test("campaign schemas reject client-provided audience permission/snapshot fields",()=>{
  assert.equal(campaignCreateSchema.safeParse({...base,authorizedCompanyIds:["507f1f77bcf86cd799439011"]}).success,false);
  assert.equal(campaignCreateSchema.safeParse({...base,createdBy:"507f1f77bcf86cd799439011"}).success,false);
});
test("audience preview enforces score bounds and strict input",()=>{
  assert.equal(audiencePreviewSchema.safeParse({audienceCriteria:{minimumIntentScore:101}}).success,false);
});
test("campaign update rejects empty updates",()=>{
  assert.equal(campaignUpdateSchema.safeParse({}).success,false);
});
