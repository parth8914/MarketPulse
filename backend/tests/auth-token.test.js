import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

const secret = "test-secret-that-is-long-enough-for-unit-tests-123456";
const options = { algorithm: "HS256", subject: "user-123", jwtid: "session-123", issuer: "marketpulse-test", audience: "marketpulse-test", expiresIn: 60 };

test("valid JWT verifies with the expected claims", () => {
 const token = jwt.sign({ csrf: crypto.randomBytes(16).toString("hex") }, secret, options);
 const claims = jwt.verify(token, secret, { algorithms: ["HS256"], issuer: options.issuer, audience: options.audience });
 assert.equal(claims.sub, "user-123");
 assert.equal(claims.jti, "session-123");
 assert.ok(claims.csrf);
});

test("missing token is rejected", () => {
 assert.throws(() => jwt.verify(undefined, secret));
});

test("tampered token is rejected", () => {
 const token = jwt.sign({ csrf: "csrf" }, secret, options);
 const tampered = token.slice(0, -2) + "aa";
 assert.throws(() => jwt.verify(tampered, secret, { algorithms: ["HS256"] }));
});

test("expired token is rejected", () => {
 const token = jwt.sign({ csrf: "csrf" }, secret, { ...options, expiresIn: -1 });
 assert.throws(() => jwt.verify(token, secret, { algorithms: ["HS256"] }), /expired/i);
});

test("wrong issuer and audience are rejected", () => {
 const token = jwt.sign({ csrf: "csrf" }, secret, options);
 assert.throws(() => jwt.verify(token, secret, { algorithms: ["HS256"], issuer: "wrong", audience: options.audience }));
 assert.throws(() => jwt.verify(token, secret, { algorithms: ["HS256"], issuer: options.issuer, audience: "wrong" }));
});

test("wrong signing algorithm is rejected", () => {
 const token = jwt.sign({ csrf: "csrf" }, secret, { ...options, algorithm: "HS384" });
 assert.throws(() => jwt.verify(token, secret, { algorithms: ["HS256"] }));
});
