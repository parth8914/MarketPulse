import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/marketpulse_test";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
process.env.JWT_SECRET ||= "test-secret-that-is-long-enough-for-marketpulse";
const { createApp } = await import("../src/app.js");
const request = (await import("supertest")).default;
const app = createApp({ allowedOrigins: ["http://localhost:5173"] });

test("activity history requires an authenticated user", async () => {
  const response = await request(app).get("/api/activities/companies/507f1f77bcf86cd799439011");
  assert.equal(response.status, 401);
});
test("public tracking endpoint rejects malformed payloads before persistence", async () => {
  const response = await request(app).post("/api/activities/tracking/events")
    .set("Origin", "https://customer.example")
    .send({ eventType: "UNKNOWN", sessionId: "bad", eventId: "bad", pagePath: "/" });
  assert.equal(response.status, 400);
});
