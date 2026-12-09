import test from "node:test";
import assert from "node:assert/strict";
import { companyCreateSchema, companyUpdateSchema, companyListQuerySchema } from "../src/validators/company.schemas.js";

test("create schema accepts valid company and rejects client-controlled intent", () => {
  const valid = companyCreateSchema.safeParse({ name: "ABC Technologies", industry: "Technology", location: "Vadodara", size: "Medium", status: "Prospect" });
  assert.equal(valid.success, true);
  const score = companyCreateSchema.safeParse({ name: "ABC Technologies", industry: "Technology", location: "Vadodara", size: "Medium", intentScore: 99 });
  assert.equal(score.success, false);
});
test("query schema bounds pagination and allowlists sort fields", () => {
  assert.equal(companyListQuerySchema.safeParse({ page: "1", limit: "25", sortBy: "intentScore" }).success, true);
  assert.equal(companyListQuerySchema.safeParse({ sortBy: "passwordHash" }).success, false);
  assert.equal(companyListQuerySchema.safeParse({ limit: "1000" }).success, false);
});
test("update schema rejects empty updates and unknown fields", () => {
  assert.equal(companyUpdateSchema.safeParse({}).success, false);
  assert.equal(companyUpdateSchema.safeParse({ intentScore: 10 }).success, false);
});
