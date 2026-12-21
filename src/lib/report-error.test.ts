// Browser error reports (report-error.ts): the endpoint a DSN gives, and what an event carries.
// Run: npx tsx src/lib/report-error.test.ts
import assert from "node:assert/strict";
import { browserName, envelope, envelopeUrl, scrub } from "./report-error";

assert.equal(envelopeUrl("https://abc123@o1.ingest.us.sentry.io/456"), "https://o1.ingest.us.sentry.io/api/456/envelope/?sentry_key=abc123&sentry_version=7");
for (const bad of [undefined, "", "not a url", "https://o1.ingest.sentry.io/456", "https://abc@o1.ingest.sentry.io/"]) assert.equal(envelopeUrl(bad), null);

assert.equal(scrub("failed for asha.k+1@example.co.uk today"), "failed for [email] today");

const err = new Error("could not save for learner@example.com");
err.stack = "Error: could not save for learner@example.com\n    at save (app.js:1:2)";
const lines = envelope(err, "window", "https://grcmentor.ai/app/desk#F1.2-1", "testing", "0".repeat(32), 1_700_000_000_000).split("\n");
assert.equal(lines.length, 3);
assert.deepEqual(JSON.parse(lines[0]), { event_id: "0".repeat(32), sent_at: "2023-11-14T22:13:20.000Z" });
assert.deepEqual(JSON.parse(lines[1]), { type: "event" });
const ev = JSON.parse(lines[2]);
assert.equal(ev.environment, "testing");
assert.equal(ev.request.url, "https://grcmentor.ai/app/desk#F1.2-1");
assert.deepEqual(ev.exception.values, [{ type: "Error", value: "could not save for [email]" }]);
assert.ok(!JSON.stringify(ev).includes("learner@example.com"), "an email address left the browser");
assert.ok(!("user" in ev) && !("cookies" in ev.request), "no user and no cookies");
// Not an Error: a rejected promise's reason can be anything.
assert.equal(JSON.parse(envelope("plain text", "promise", "p", "e", "1").split("\n")[2]).exception.values[0].value, "plain text");
assert.equal(JSON.parse(envelope({ code: 7 }, "promise", "p", "e", "1").split("\n")[2]).exception.values[0].value, '{"code":7}');

console.log("report-error: ok");

// The browser tag names the browser and its major version, nothing more of the user agent.
assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"), "Chrome 131");
assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"), "Edge 131");
assert.equal(browserName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"), "Safari 18");
assert.equal(browserName("curl/8"), "other");
assert.deepEqual(JSON.parse(envelope("x", "window", "p", "e", "1", 0, { name: "Chrome 131", lang: "hi-IN" }).split("\n")[2]).tags, { where: "window", browser: "Chrome 131", lang: "hi-IN" });
