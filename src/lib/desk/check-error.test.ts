// A failed desk check says what happened and what to do, and a failure on our side reaches the owner once (admin › Issues).
// Run: npx tsx src/lib/desk/check-error.test.ts
import assert from "node:assert/strict";
import { ApiError } from "../api";
import { checkFailure, reportCheckFailure } from "./check-error";

async function main() {
  const posted: { url: string; body: { note: string } }[] = [];
  globalThis.fetch = (async (u: string, init?: RequestInit) => {
    posted.push({ url: String(u), body: JSON.parse(String(init?.body)) });
    return new Response("{}", { status: 201 });
  }) as typeof fetch;

  assert.match(checkFailure(new TypeError("Failed to fetch")), /connection/);
  assert.match(checkFailure(new ApiError(0, "x")), /did not answer within 15 seconds/);
  assert.match(checkFailure(new ApiError(429, "Rate limit exceeded: 120 per 1 hour")), /^Rate limit exceeded: 120 per 1 hour\. Wait/);
  assert.match(checkFailure(new ApiError(401, "x")), /Sign in again/);
  assert.equal(checkFailure(new ApiError(409, "Complete step 3 of T5.1 first")), "Complete step 3 of T5.1 first.");
  assert.match(checkFailure(new ApiError(422, "String should have at most 200 characters")), /refused \(error 422\).*reported/);
  for (const m of [checkFailure(new ApiError(500, "x")), checkFailure(new ApiError(0, "x"))]) assert.ok(!/^Could not check\. Try again\.$/.test(m));

  // Reported: a refusal and a timeout, once each per check; never the learner's own (429, signed out) nor a dropped line.
  reportCheckFailure(new ApiError(422, "String should have at most 200 characters"), "Check my answers on T6.2 step 7");
  reportCheckFailure(new ApiError(422, "String should have at most 200 characters"), "Check my answers on T6.2 step 7");
  reportCheckFailure(new ApiError(0, "x"), "Check my answers on T6.2 step 7");
  for (const e of [new ApiError(429, "x"), new ApiError(401, "x"), new ApiError(403, "x"), new TypeError("Failed to fetch")]) reportCheckFailure(e, "x");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(posted.length, 2, posted.map((p) => p.body.note).join("\n"));
  assert.ok(posted.every((p) => p.url.endsWith("/me/feedback")));
  assert.equal(posted[0].body.note, "Automatic report from the desk: Check my answers on T6.2 step 7 failed (422: String should have at most 200 characters).");
  assert.ok(!posted.some((p) => p.body.note.startsWith("STUCK:")), "not a stuck report: those send an email");
  console.log("check-error ok");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
