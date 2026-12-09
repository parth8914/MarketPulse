import test from "node:test";
import assert from "node:assert/strict";

test("task and notification APIs require an authenticated session", async () => {
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/marketpulse_api_test";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-for-hs256";
  process.env.JWT_TTL_SECONDS = "3600";
  process.env.JWT_ISSUER = "marketpulse-api";
  process.env.JWT_AUDIENCE = "marketpulse-web";
  const { createApp } = await import("../src/app.js");
  const request = (await import("supertest")).default;
  const app = createApp({ allowedOrigins: ["http://localhost:5173"] });
  for (const path of ["/api/tasks", "/api/notifications"]) {
    const response = await request(app).get(path);
    assert.equal(response.status, 401, path);
  }
});

test("task due-state helper marks only unfinished past-due tasks as overdue", async () => {
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/marketpulse_api_test";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-for-hs256";
  process.env.JWT_TTL_SECONDS = "3600";
  process.env.JWT_ISSUER = "marketpulse-api";
  process.env.JWT_AUDIENCE = "marketpulse-web";
  const { isTaskOverdue } = await import("../src/services/task.service.js");
  const now = new Date("2026-12-15T12:00:00.000Z");
  assert.equal(isTaskOverdue({ status: "Pending", dueDate: new Date("2026-12-15T11:59:00.000Z") }, now), true);
  assert.equal(isTaskOverdue({ status: "In Progress", dueDate: new Date("2026-12-15T13:00:00.000Z") }, now), false);
  assert.equal(isTaskOverdue({ status: "Completed", dueDate: new Date("2026-12-14T11:00:00.000Z") }, now), false);
  assert.equal(isTaskOverdue({ status: "Cancelled", dueDate: new Date("2026-12-14T11:00:00.000Z") }, now), false);
});
