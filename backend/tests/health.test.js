import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp({ allowedOrigins: ["http://localhost:5173"] });

test("GET /api/health returns the expected response when MongoDB is connected", async () => {
  const originalReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;

  try {
    const response = await request(app).get("/api/health");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      message: "MarketPulse API is running"
    });
  } finally {
    mongoose.connection.readyState = originalReadyState;
  }
});

test("GET /api/health reports unavailable database when disconnected", async () => {
  const originalReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 0;

  try {
    const response = await request(app).get("/api/health");
    assert.equal(response.status, 503);
    assert.equal(response.body.success, false);
  } finally {
    mongoose.connection.readyState = originalReadyState;
  }
});

test("unknown routes return a consistent 404 response", async () => {
  const response = await request(app).get("/api/does-not-exist");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
});
