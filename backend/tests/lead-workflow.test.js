import test from "node:test";
import assert from "node:assert/strict";
import { LEAD_TRANSITIONS, canTransitionLead } from "../src/services/lead-workflow.js";

test("lead pipeline allows only the defined forward progression and Lost",()=>{
 assert.deepEqual(LEAD_TRANSITIONS.New,["Contacted","Lost"]);
 assert.equal(canTransitionLead("New","Contacted"),true);
 assert.equal(canTransitionLead("Contacted","Qualified"),true);
 assert.equal(canTransitionLead("Qualified","Proposal"),true);
 assert.equal(canTransitionLead("Proposal","Negotiation"),true);
 assert.equal(canTransitionLead("Negotiation","Converted"),true);
 assert.equal(canTransitionLead("New","Lost"),true);
 assert.equal(canTransitionLead("Proposal","New"),false);
 assert.equal(canTransitionLead("New","Converted"),false);
 assert.equal(canTransitionLead("Converted","Lost"),false);
 assert.equal(canTransitionLead("Lost","New"),false);
});
