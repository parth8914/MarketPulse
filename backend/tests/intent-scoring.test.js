import test from "node:test";
import assert from "node:assert/strict";
import { INTENT_SCORING_CONFIG, classifyIntentScore } from "../src/config/intent-scoring.config.js";
import { calculateIntentScore } from "../src/services/activity-scoring.service.js";

test("central scoring policy contains the requested event weights", () => {
  assert.deepEqual(INTENT_SCORING_CONFIG.EVENT_POINTS, {
    HOMEPAGE_VISIT: 5,
    PRODUCT_PAGE_VISIT: 10,
    PRICING_PAGE_VISIT: 20,
    BROCHURE_DOWNLOAD: 15,
    CONTACT_FORM_SUBMISSION: 30,
    WEBSITE_VISIT: 0
  });
});

test("example event mix produces 50 points and Medium classification", () => {
  const result = calculateIntentScore({
    byType: [
      { _id: "HOMEPAGE_VISIT", count: 1, points: 5 },
      { _id: "PRODUCT_PAGE_VISIT", count: 1, points: 10 },
      { _id: "PRICING_PAGE_VISIT", count: 1, points: 20 },
      { _id: "BROCHURE_DOWNLOAD", count: 1, points: 15 }
    ]
  });
  assert.equal(result.score, 50);
  assert.equal(result.intentLevel, "Medium");
  assert.equal(result.breakdown.rawTotal, 50);
});

test("classification boundaries are exact", () => {
  assert.equal(classifyIntentScore(0), "Low");
  assert.equal(classifyIntentScore(39), "Low");
  assert.equal(classifyIntentScore(40), "Medium");
  assert.equal(classifyIntentScore(69), "Medium");
  assert.equal(classifyIntentScore(70), "High");
  assert.equal(classifyIntentScore(100), "High");
});

test("repeated website visits earn ten points per 30-minute return window", () => {
  const result = calculateIntentScore({ repeatedVisitCount: 2 });
  assert.equal(result.breakdown.repeatedWebsiteVisits.count, 2);
  assert.equal(result.breakdown.repeatedWebsiteVisits.points, 20);
  assert.equal(result.score, 20);
});

test("score is capped at 100 while retaining the uncapped explanation", () => {
  const result = calculateIntentScore({
    byType: [{ _id: "CONTACT_FORM_SUBMISSION", count: 5, points: 150 }],
    repeatedVisitCount: 2
  });
  assert.equal(result.score, 100);
  assert.equal(result.intentLevel, "High");
  assert.equal(result.breakdown.rawTotal, 170);
  assert.equal(result.breakdown.cappedPoints, 70);
});

test("unknown or invalid scores cannot be classified", () => {
  assert.throws(() => classifyIntentScore(-1), RangeError);
  assert.throws(() => classifyIntentScore(101), RangeError);
});
