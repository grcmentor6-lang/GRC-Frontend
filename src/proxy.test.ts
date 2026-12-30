// Course content (public/desk/) reaches a signed-in, entitled caller only, whatever spelling the path takes.
// Run: npx tsx src/proxy.test.ts
import assert from "node:assert/strict";
import { isCourseContent, verdictFor } from "./proxy";

async function main() {
  for (const p of ["/desk/sample.json", "/DESK/sample.json", "/%64esk/sample.json", "/desk%2Fsample.json", "/_next/static/..%2F..%2Fdesk/sample.json", "/x/..%5Cdesk/labs/a.json", "//desk/docs/A.md", "/%E0%A4%A"])
    assert.ok(isCourseContent(p), p);
  for (const p of ["/", "/app/desk", "/desk", "/app/desk/x.json", "/favicon.ico", "/_next/static/chunks/a.js"]) assert.ok(!isCourseContent(p), p);

  let calls = 0;
  const me = (status: number, body: object) => (async () => (calls++, new Response(JSON.stringify(body), { status }))) as unknown as typeof fetch;
  assert.equal(await verdictFor(null, me(200, { enrolled: true })), 401);
  assert.equal(await verdictFor("Basic abc", me(200, { enrolled: true })), 401);
  assert.equal(calls, 0, "no token: the backend is not asked");
  assert.equal(await verdictFor("Bearer ok", me(200, { enrolled: true })), 200);
  assert.equal(await verdictFor("Bearer ok", me(401, {})), 200, "remembered for a minute");
  assert.equal(calls, 1);
  assert.equal(await verdictFor("Bearer old", me(200, { free_access: true })), 200, "older backend: the free seat");
  assert.equal(await verdictFor("Bearer unpaid", me(200, { enrolled: false, free_access: true })), 402);
  assert.equal(await verdictFor("Bearer expired", me(401, {})), 401);
  const by = (of: Record<string, number>) => (async (u: string) => new Response("{}", { status: of[new URL(u).pathname] })) as unknown as typeof fetch;
  assert.equal(await verdictFor("Bearer mentor", by({ "/me": 401, "/mentor/me": 200 })), 200, "a mentor reads their mentees' work against the content");
  assert.equal(await verdictFor("Bearer neither", by({ "/me": 401, "/mentor/me": 401 })), 401);
  assert.equal(await verdictFor("Bearer unsure", by({ "/me": 401, "/mentor/me": 503 })), 503);
  const down = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
  assert.equal(await verdictFor("Bearer down", down), 503);
  assert.equal(await verdictFor("Bearer down", me(200, { enrolled: true })), 200, "a 503 is not remembered");
  console.log("proxy: ok");
}
main();
