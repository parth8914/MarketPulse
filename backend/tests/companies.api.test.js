import test from "node:test";
import assert from "node:assert/strict";

test("company routes reject unauthenticated requests before exposing records", async () => {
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

  for (const [method, path] of [
    ["get", "/api/companies"],
    ["post", "/api/companies"],
    ["get", "/api/companies/507f1f77bcf86cd799439011"],
    ["put", "/api/companies/507f1f77bcf86cd799439011"],
    ["delete", "/api/companies/507f1f77bcf86cd799439011"]
  ]) {
    const response = await request(app)[method](path).send({});
    assert.equal(response.status, 401, method.toUpperCase() + " " + path + " must require authentication");
  }
});
