// Run: npx tsx src/lib/account.test.ts
// The delete button stays disabled until the learner has typed their own email and given a password.
import assert from "node:assert/strict";
import { canConfirmDelete, exportFilename } from "./account";

const me = "Learner@Example.com";
assert.equal(canConfirmDelete("", me, "pw"), false, "nothing typed");
assert.equal(canConfirmDelete("learner@example.co", me, "pw"), false, "a near miss is not a match");
assert.equal(canConfirmDelete("someone@example.com", me, "pw"), false, "another account's address");
assert.equal(canConfirmDelete("learner@example.com", me, ""), false, "no password");
assert.equal(canConfirmDelete("  learner@EXAMPLE.com ", me, "pw"), true, "case and spaces ignored");
assert.equal(canConfirmDelete("learner@example.com", null, "pw"), false, "no signed-in account");
assert.equal(exportFilename(new Date("2026-12-01T10:00:00Z")), "grcmentor-data-2026-12-01.json");
console.log("account.test.ts: ok");
