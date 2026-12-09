import test from "node:test";
import assert from "node:assert/strict";
import { ingestActivitySchema, createVisitorSessionSchema } from "../src/validators/activity.schemas.js";

const sessionId = "a".repeat(43);
const eventId = "event-id-00000001";
test("activity event allowlist accepts supported event and bounded metadata", () => {
  const parsed = ingestActivitySchema.safeParse({ eventType: "PRICING_PAGE_VISIT", sessionId, eventId, pagePath: "/pricing" });
  assert.equal(parsed.success, true);
});
test("activity ingestion rejects unknown events, company IDs, and client timestamps", () => {
  for (const body of [
    { eventType: "UNKNOWN", sessionId, eventId, pagePath: "/" },
    { eventType: "HOMEPAGE_VISIT", sessionId, eventId, pagePath: "/", companyId: "507f1f77bcf86cd799439011" },
    { eventType: "HOMEPAGE_VISIT", sessionId, eventId, pagePath: "/", occurredAt: "2020-01-01" }
  ]) assert.equal(ingestActivitySchema.safeParse(body).success, false);
});
test("metadata must match the selected event type and paths are constrained", () => {
  assert.equal(ingestActivitySchema.safeParse({ eventType: "PRICING_PAGE_VISIT", sessionId, eventId, pagePath: "/pricing", metadata: { assetCode: "file" } }).success, false);
  assert.equal(ingestActivitySchema.safeParse({ eventType: "HOMEPAGE_VISIT", sessionId, eventId, pagePath: "/other" }).success, false);
});
test("visitor session creation requires a sufficiently long site key", () => {
  assert.equal(createVisitorSessionSchema.safeParse({ siteKey: "short" }).success, false);
});
