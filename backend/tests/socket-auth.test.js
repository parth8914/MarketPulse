import test from "node:test";
import assert from "node:assert/strict";

test("Socket.IO rejects connections without the authenticated session cookie", async () => {
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/marketpulse_api_test";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-for-hs256";
  process.env.JWT_TTL_SECONDS = "3600";
  process.env.JWT_ISSUER = "marketpulse-api";
  process.env.JWT_AUDIENCE = "marketpulse-web";
  const { authenticateSocket } = await import("../src/realtime/socket.js");
  await assert.rejects(
    () => authenticateSocket({ handshake: { headers: {} } }),
    /Authentication required/
  );
});
