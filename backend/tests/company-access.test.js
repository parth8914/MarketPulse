import test from "node:test";
import assert from "node:assert/strict";
import { companyAccessKind, canWriteCompanies, canArchiveCompanies } from "../src/services/company-access.js";

test("company read scope is role-specific", () => {
  assert.equal(companyAccessKind("Admin"), "global");
  assert.equal(companyAccessKind("Sales Manager"), "team");
  assert.equal(companyAccessKind("Sales Representative"), "assigned");
  assert.equal(companyAccessKind("Marketing Manager"), "read-only-global");
  assert.equal(companyAccessKind("unknown"), "denied");
});
test("marketing can read but cannot mutate; only admin and managers archive", () => {
  assert.equal(canWriteCompanies("Marketing Manager"), false);
  assert.equal(canWriteCompanies("Sales Representative"), true);
  assert.equal(canArchiveCompanies("Sales Representative"), false);
  assert.equal(canArchiveCompanies("Sales Manager"), true);
});
