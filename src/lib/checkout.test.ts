// Run: npx tsx src/lib/checkout.test.ts
// Entitlement read, the 402 decision, the success-page polling state machine, post-sign-in return path.
import assert from "node:assert/strict";
import type { User } from "./auth";
import { isEntitled } from "./entitlement";
import { POLL_MAX_ATTEMPTS, formatMoney, pollDecision, safeNext, shouldSendToCheckout } from "./checkout-rules";

const u = (o: Partial<User>) => o as User;
assert.equal(isEntitled(null), false);
assert.equal(isEntitled(u({ enrolled: true, freeAccess: false })), true, "the backend's answer wins");
assert.equal(isEntitled(u({ enrolled: false, freeAccess: true })), false, "a revoked enrollment beats the old seat flag");
assert.equal(isEntitled(u({ freeAccess: true })), true, "older backend: free seat");
assert.equal(isEntitled(u({ freeAccess: false })), false);

assert.equal(shouldSendToCheckout(402, "grc101", "x", "/app/desk"), true);
assert.equal(shouldSendToCheckout(402, null, "You are not enrolled in GRC 101. Buy the programme to open it.", "/app"), true, "header hidden by CORS");
assert.equal(shouldSendToCheckout(402, null, "Payment required", "/app"), false, "a 402 that is not ours");
assert.equal(shouldSendToCheckout(403, "grc101", "x", "/app"), false);
assert.equal(shouldSendToCheckout(402, "grc101", "x", "/checkout"), false, "no loop");
assert.equal(shouldSendToCheckout(402, "grc101", "x", "/checkout/success"), false, "no loop");
assert.equal(shouldSendToCheckout(402, "grc101", "x", "/checkoutx"), true);

assert.equal(pollDecision(true, 1), "confirmed");
assert.equal(pollDecision(false, 1), "again");
assert.equal(pollDecision(null, POLL_MAX_ATTEMPTS - 1), "again", "a failed call is retried");
assert.equal(pollDecision(false, POLL_MAX_ATTEMPTS), "unconfirmed", "bounded");
assert.equal(pollDecision(true, POLL_MAX_ATTEMPTS), "confirmed", "the last answer still counts");
assert.equal(pollDecision(false, 1, true), "unpaid", "an unpaid checkout stops at once");
assert.equal(pollDecision(true, 1, true), "confirmed", "enrolled wins");

assert.equal(safeNext("/checkout"), "/checkout");
assert.equal(safeNext("//evil.com"), null);
assert.equal(safeNext("https://evil.com"), null);
assert.equal(safeNext("/\\evil.com"), null);
assert.equal(safeNext(null), null);

assert.equal(formatMoney(12500, "usd"), "$125.00");
console.log("checkout.test.ts: ok");
