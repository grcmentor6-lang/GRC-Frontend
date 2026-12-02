/** No placeholder ever reaches the page: an unconfirmed term drops its line. Run: npx tsx src/lib/internship.test.ts */
import assert from "node:assert/strict";
import { eligibility, termsLine } from "./internship";

const none = { minScorePercent: null, finishWithinWeeks: null, duration: null, format: null, stipend: null };
assert.equal(termsLine(none), null);
assert.equal(eligibility(none).length, 3);
for (const l of eligibility(none)) assert.doesNotMatch(l, /\[|null|undefined|XX/);
const all = { minScorePercent: 70, finishWithinWeeks: 14, duration: "3 months", format: "Remote", stipend: "Unpaid" };
assert.equal(termsLine(all), "Duration: 3 months. Format: Remote. Stipend: Unpaid.");
assert.equal(eligibility(all).length, 4);
assert.match(eligibility(all)[1], /at least 70%/);
console.log("internship terms: ok");
