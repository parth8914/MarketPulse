import test from "node:test";
import assert from "node:assert/strict";
import { authorize } from "../src/middleware/authorize.js";

function runGuard(roles, user) {
 return new Promise((resolve) => {
  const req={user};
  const res={};
  let forwarded=null;
  authorize(...roles)(req,res,(error)=>{forwarded=error||null;resolve(forwarded)});
 });
}

test("authorization denies requests without an authenticated user", async()=>{
 const error=await runGuard(["Admin"],null);
 assert.equal(error.statusCode,401);
});

test("authorization denies a role not on the allowlist",async()=>{
 const error=await runGuard(["Admin"],{role:"Sales Representative"});
 assert.equal(error.statusCode,403);
});

test("authorization allows an explicitly permitted role",async()=>{
 const error=await runGuard(["Admin","Sales Manager"],{role:"Sales Manager"});
 assert.equal(error,null);
});
