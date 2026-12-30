// Run: npx tsx src/lib/mentor.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inOrder, menteeWork, nextSession, weekNow, type Mentee } from "./mentor";
import { CANONICAL } from "./desk/names";

const now = Date.parse("2027-01-04T10:00:00Z");
const s = (n: number, startsAt: string) => ({ n, startsAt, joinUrl: null });
assert.equal(nextSession([s(1, "2026-12-01T09:00:00Z"), s(2, "2027-01-04T09:45:00Z")], 30, now)?.n, 2, "still running: it is the next one");
assert.equal(nextSession([s(1, "2027-01-04T09:30:00Z")], 30, now), null, "just over");
const m = (id: string, ...sessions: ReturnType<typeof s>[]) => ({ id, sessions }) as unknown as Mentee;
assert.deepEqual(inOrder([m("a"), m("b", s(1, "2027-01-09T09:00:00Z")), m("c"), m("d", s(1, "2027-01-05T09:00:00Z"))], 30, now).map((x) => x.id), ["d", "b", "a", "c"]);
const day = new Date(2027, 0, 4, 12).getTime();
assert.deepEqual([weekNow(null, day), weekNow("2027-01-05", day), weekNow("2027-01-04", day), weekNow("2026-12-28", day), weekNow("2026-10-12", day)], [null, null, 1, 2, null]);

// A mentee's work is read in the mentee's own names, with the option letters left as the server keeps them (the desk
// turns those into the order that mentee saw), and as the mentor, never as a learner signed in to the same browser.
const file = (p: string) => readFileSync(new URL(`../../public${p}`, import.meta.url), "utf8");
const orgs = CANONICAL.orgs.map((o) => ({ ...o, name: `Renamed ${o.key} Ltd`, short: `Ren${o.key}` }));
const said = `${CANONICAL.orgs[0].name} keeps it.`;
const item = { id: "F1.1-D1", title: said, kind: "decision", fraction: 0, why: said, wrong: [{ label: "", pick: `A: ${said}`, best: "C: x", why: "" }], worth: 100, earned: 0, lost: 100 };
const reply = {
  minutes: 30, mentee: { id: "m", name: "M", start_date: "2026-11-26", sessions: [] }, identity: { mentee_id: "M2606-00042", orgs },
  data: JSON.stringify({ answers: { "GRC101#v": "li1:reset" }, picks: { "F1.1-2": "A" } }),
  record: { steps_completed: ["F1.1-2"], tasks: [{ task_id: "F1.1", submitted_at: "2026-12-01T10:00:00Z", released_score: 0, score_breakdown: { score: 0, note: "", items: [item] } }] },
};
const asked: string[] = [];
globalThis.localStorage = { getItem: (k: string) => (k === "grc_mentor_token" ? "mentor-token" : "learner-token"), setItem() {}, removeItem() {} } as unknown as Storage;
globalThis.fetch = (async (u: string, init?: RequestInit) => {
  asked.push(`${String(u).replace(/^https?:\/\/[^/]+/, "")} ${new Headers(init?.headers).get("authorization") ?? "-"}`);
  return new Response(String(u).includes("/mentor/") ? JSON.stringify(reply) : file(String(u)), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;
menteeWork("m").then((w) => {
  assert.equal(w.identity.menteeId, "M2606-00042");
  assert.equal(w.desk.orgs.A.name, "Renamed A Ltd");
  const got = w.breakdowns["F1.1"].items[0];
  assert.deepEqual([got.title, got.wrong[0].pick, got.wrong[0].best], ["Renamed A Ltd keeps it.", "A: Renamed A Ltd keeps it.", "C: x"]);
  assert.deepEqual([w.scores["F1.1"], !!w.progress.submitted["F1.1"], w.progress.done["F1.1-2"]], [0, true, true]);
  assert.ok(asked.length > 1 && asked.every((a) => !a.includes("learner-token")), asked.join("\n"));
  console.log("mentor: ok");
}, (e) => { console.error(e); process.exit(1); });
