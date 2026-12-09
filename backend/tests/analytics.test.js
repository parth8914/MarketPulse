import test from "node:test";
import assert from "node:assert/strict";
import { analyticsCapabilities, buildCampaignPerformancePipeline, resolveDateRange, zonedMidnightToUtc } from "../src/services/analytics.service.js";
import { dashboardQuerySchema } from "../src/validators/analytics.schemas.js";

test("analytics capabilities preserve sales and marketing module boundaries", () => {
  assert.deepEqual(analyticsCapabilities("Admin"), { salesAnalytics: true, marketingAnalytics: true });
  assert.deepEqual(analyticsCapabilities("Sales Manager"), { salesAnalytics: true, marketingAnalytics: false });
  assert.deepEqual(analyticsCapabilities("Sales Representative"), { salesAnalytics: true, marketingAnalytics: false });
  assert.deepEqual(analyticsCapabilities("Marketing Manager"), { salesAnalytics: false, marketingAnalytics: true });
  assert.deepEqual(analyticsCapabilities("Unknown"), { salesAnalytics: false, marketingAnalytics: false });
});

test("date filters validate calendar dates, timezone, ordering and bounded range", () => {
  assert.equal(dashboardQuerySchema.safeParse({ from: "2026-02-30", to: "2026-03-01" }).success, false);
  assert.equal(dashboardQuerySchema.safeParse({ from: "2026-03-02", to: "2026-03-01" }).success, false);
  assert.equal(dashboardQuerySchema.safeParse({ timezone: "Mars/Olympus" }).success, false);
  assert.equal(dashboardQuerySchema.safeParse({ from: "2024-01-01", to: "2026-12-31" }).success, false);
  assert.equal(dashboardQuerySchema.safeParse({ from: "2026-01-01", to: "2026-12-31", timezone: "Asia/Kolkata" }).success, true);
});

test("a to-only filter derives its default start from that historical end date", () => {
  const range = resolveDateRange({ to: "2025-06-15", timezone: "UTC" }, new Date("2026-12-09T12:00:00.000Z"));
  assert.equal(range.from, "2024-07-01");
  assert.equal(range.to, "2025-06-15");
});

test("local calendar boundaries convert to correct UTC instants", () => {
  assert.equal(zonedMidnightToUtc("2026-12-01", "Asia/Kolkata").toISOString(), "2026-11-30T18:30:00.000Z");
  assert.equal(zonedMidnightToUtc("2026-12-01", "America/New_York").toISOString(), "2026-12-01T05:00:00.000Z");
});

test("date range uses inclusive local end date and exclusive next midnight", () => {
  const range = resolveDateRange({ from: "2026-12-01", to: "2026-12-31", timezone: "Asia/Kolkata" });
  assert.equal(range.startAt.toISOString(), "2026-11-30T18:30:00.000Z");
  assert.equal(range.endExclusive.toISOString(), "2026-12-31T18:30:00.000Z");
  assert.equal(range.endAt.toISOString(), "2026-12-31T18:29:59.999Z");
});

test("campaign performance aggregation counts conversions from each joined account", () => {
  const pipeline = buildCampaignPerformancePipeline({
    startAt: new Date("2026-12-01T00:00:00.000Z"),
    endExclusive: new Date("2027-01-01T00:00:00.000Z")
  });
  const projection = pipeline.find((stage) => stage.$project)?.$project;
  assert.equal(projection.convertedCompanies.$size.$filter.cond.$ne[0], "$$account.conversionLead");
  assert.equal(pipeline.at(-1).$limit, 20);
});
