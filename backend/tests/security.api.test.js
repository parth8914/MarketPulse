import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/marketpulse_security_test";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
process.env.JWT_SECRET ||= "security-test-secret-that-is-long-enough-for-hs256";
process.env.JWT_TTL_SECONDS ||= "3600";
process.env.JWT_ISSUER ||= "marketpulse-api";
process.env.JWT_AUDIENCE ||= "marketpulse-web";

test("API security headers and exact-origin CORS policy are applied", async () => {
  const { createApp } = await import("../src/app.js");
  const request = (await import("supertest")).default;
  const app = createApp({ allowedOrigins: ["http://localhost:5173"], trustProxyHops: 1 });
  assert.equal(app.get("trust proxy"), 1);

  const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
  assert.equal(allowed.headers["access-control-allow-origin"], "http://localhost:5173");
  assert.equal(allowed.headers["access-control-allow-credentials"], "true");
  assert.equal(allowed.headers["x-powered-by"], undefined);
  assert.ok(allowed.headers["x-content-type-options"]);

  const denied = await request(app).get("/api/health").set("Origin", "https://untrusted.example");
  assert.equal(denied.status, 403);
  assert.equal(denied.headers["access-control-allow-origin"], undefined);
});

test("all business APIs reject unauthenticated reads and writes", async () => {
  const { createApp } = await import("../src/app.js");
  const request = (await import("supertest")).default;
  const app = createApp({ allowedOrigins: ["http://localhost:5173"] });
  const reads = [
    "/api/users", "/api/companies", "/api/contacts", "/api/leads",
    "/api/activities/companies/507f1f77bcf86cd799439011",
    "/api/campaigns", "/api/analytics/dashboard", "/api/tasks", "/api/notifications"
  ];
  for (const path of reads) {
    const response = await request(app).get(path);
    assert.equal(response.status, 401, path);
  }
  const writes = [
    ["/api/companies", { name: "Test", industry: "Technology", location: "Test", size: "Small" }],
    ["/api/leads", { name: "Test lead", company: "507f1f77bcf86cd799439011" }],
    ["/api/campaigns", { name: "Test campaign" }],
    ["/api/tasks", { title: "Test task" }]
  ];
  for (const [path, body] of writes) {
    const response = await request(app).post(path).set("Origin", "http://localhost:5173").send(body);
    assert.equal(response.status, 401, path);
  }
});

test("CSRF guard rejects absent and mismatched tokens and accepts exact token", async () => {
  const { requireCsrf } = await import("../src/middleware/authenticate.js");
  const run = (header, expected) => new Promise((resolve) => {
    const req = { get: () => header, auth: { csrfToken: expected } };
    requireCsrf(req, {}, (error) => resolve(error || null));
  });
  assert.equal((await run(undefined, "expected-token")).statusCode, 403);
  assert.equal((await run("wrong-token", "expected-token")).statusCode, 403);
  assert.equal(await run("expected-token", "expected-token"), null);
});
