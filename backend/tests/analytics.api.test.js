import test from "node:test";
import assert from "node:assert/strict";

test("analytics dashboard requires authentication", async () => {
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
  const response = await request(app).get("/api/analytics/dashboard?from=2026-01-01&to=2026-12-31&timezone=Asia%2FKolkata");
  assert.equal(response.status, 401);
});
