import test from "node:test";
import assert from "node:assert/strict";
import { buildAudienceFilter } from "../src/services/campaign-audience.service.js";
test("audience query filters active companies and all supplied criteria",()=>{assert.deepEqual(buildAudienceFilter({industry:"Technology",location:"Vadodara",size:"Large",minimumIntentScore:40}),{isArchived:false,intentScore:{$gte:40},industry:"Technology",location:"Vadodara",size:"Large"});});
test("selected IDs narrow, but do not replace, eligibility filters",()=>{const id="507f1f77bcf86cd799439011";const filter=buildAudienceFilter({minimumIntentScore:0},[id]);assert.deepEqual(filter._id,{$in:[id]});assert.equal(filter.isArchived,false);});