// The dashboards (dash.ts): closed until their task is handed in, silent about any task that is not, and complete once
// it is. The learner here picks from each column's own list, so this needs no answer key and reads none.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DASHES, DASH_READS, activeAsk, lineChecks, lineKey, lineOk, readKey, RATINGS, WAITING, actions, clauseBars, controls, controlBars, dashById, dashOpen, evidenceSplit, findingBars, group, maturityBars, measures, risks, riskRow, say, supplierBars, total, type Bar, type Row } from "./dash";
import type { Desk } from "./model";
import type { Progress } from "./progress";
import { REGISTERS, regKey } from "./registers";
import { lockedWhy, stepAnswered } from "./work";

const desk = JSON.parse(readFileSync(join(import.meta.dirname, "../../../public/desk/sample.json"), "utf8")) as Desk;
for (const [id, t] of Object.entries(desk.tasks)) t.id = id;
const all = (submitted: string[]): Progress => {
  const p = { done: {}, picks: {}, answers: {}, submitted: Object.fromEntries(submitted.map((t) => [t, "2026-12-01T00:00:00Z"])), msgs: {}, acks: {}, grids: {}, logs: {}, decisions: {}, rowChecks: {}, guides: {} } as unknown as Progress;
  for (const [k, reg] of Object.entries(REGISTERS)) {
    const t = desk.tasks[k.split(" ")[0]], g: Record<string, string> = {};
    reg.rows.forEach((row, ri) => {
      const live = [...row];
      reg.cols.forEach((c, ci) => {
        if (row[ci] || !reg.mine(row, desk)) return;
        const n = Object.keys(reg.steps).find((x) => reg.steps[Number(x)].includes(ci));
        const os = typeof c.opts === "function" ? c.opts(desk, live, 0, p) : c.opts === "step" ? (t?.steps[Number(n) - 1]?.opt as string[] | undefined) : c.opts;
        // T4.2's scores and T11.1's values depend on cells derived elsewhere: typed here.
        const v = os?.length ? os[ri % os.length] : k === "T4.2 RR" && (ci === 3 || ci === 6) ? (ci === 3 ? "4 × 4 = 16 High" : "3 × 4 = 12 Medium") : k === "T11.1 DASH" && ci === 5 ? "50.0%" : `own words ${ri}`;
        g[`${ri},${ci}`] = live[ci] = v;
      });
    });
    p.grids![regKey(t?.id ?? k.split(" ")[0], reg.code)] = g;
  }
  return p;
};
const cs0 = () => controls(desk, all(desk.order));
const sum = (bs: Bar[]) => bs.reduce((n, b) => n + total(b.parts), 0);

// Nothing handed in: every dashboard is closed, and no register the learner has filled is counted.
const none = all([]);
for (const d of Object.values(DASHES)) assert.equal(dashOpen(none, d), false, `${d.id} is closed at the start`);
assert.equal(sum(maturityBars(controls(desk, none))) + sum(clauseBars(desk, none).status) + sum(supplierBars(desk, none)) + sum(findingBars(desk, none)) + total(actions(desk, none)) + measures(desk, none).length, 0, "no counts before a hand-in");
assert.ok(controls(desk, none).every((c) => c.status === WAITING && c.level === WAITING && !c.evidence), "no control status before its sprint is handed in");
assert.ok(risks(desk, none).every((r) => !r.mine), "the learner's own risks wait for T4.2");

// Each task, handed in by itself, fills its own part and nobody else's.
for (const id of desk.order) {
  const p = all([id]);
  assert.ok(controls(desk, p).every((c) => c.status === WAITING || c.task === id), `${id}: only its own controls are counted`);
  for (const b of findingBars(desk, p)) assert.equal(!!b.waits, b.sub !== id, `${id}: ${b.label} waits for ${b.sub}`);
  assert.equal(actions(desk, p).length > 0, id === "T12.1", `${id}: the tracker`);
  assert.equal(measures(desk, p).length > 0, id === "T11.1", `${id}: the measures`);
}
// The steps the charts could answer: the bands are asked in T4.1, the statuses in T12.1.
assert.equal(DASHES["risk|Score Risk"].after, "T4.1");
const before = desk.order.slice(0, desk.order.indexOf("T12.1"));
assert.equal(dashOpen(all(before), DASHES["risk|Mitigation Tracker"]), false, "the summary waits for T12.1");
assert.equal(total(actions(desk, all(before))), 0);

// A step reads a dashboard only once it is open by then, and never the step that asks what it would show.
for (const [at, read] of Object.entries(DASH_READS)) {
  const [t, n] = at.split("-");
  assert.ok(desk.tasks[t]?.steps[Number(n) - 1], `${at}: a real step`);
  const by = all(desk.order.slice(0, desk.order.indexOf(t)));
  for (let i = 1; i < Number(n); i++) by.done[`${t}-${i}`] = "2026-12-01T00:00:00Z" as never;
  for (const a of read.asks) assert.ok(dashOpen(by, dashById(a.dash)!), `${at}: ${a.dash} is open by then`);
  if (read.line) assert.equal(lineOk(read.line.example, read.line), false, `${at}: the example copied out does not pass`);
  if (read.line) assert.equal(lineOk(read.line.model, read.line), true, `${at}: the model line passes its own checks`);
}
{
  const line = DASH_READS["T5.1-1"].line!, id = line.needs[0].any[0][0], met = (t: string) => lineChecks(t, line).map((c) => c.ok);
  assert.deepEqual(met(""), [false, false, false]);
  assert.deepEqual(met(`We treat ${id} first in 2026`), [true, false, false], "a year does not name the score");
  assert.deepEqual(met(`${id.toLowerCase()} scores 20.`), [true, true, false]);
}
for (const k of ["T11.1-4", "T12.1-1", "T12.1-3", "T12.1-4"]) assert.equal(DASH_READS[k], undefined, `${k}: a dashboard would answer it`);
// The reading holds its step until it is found and its line written, and never a step already done.
{
  const read = DASH_READS["T5.1-1"], asks = read.asks, t = desk.tasks["T5.1"], s1 = t.steps[0], here = { task: "T5.1", n: 1 };
  read.asks = asks.map((a) => ({ ...a, right: () => [a.at] }));
  const p = all(desk.order.slice(0, desk.order.indexOf("T5.1")));
  p.acks["T5.1-1"] = ["ids", "due"];
  assert.equal(activeAsk(desk, p, here)?.id, "top");
  assert.equal(stepAnswered(desk, p, t, s1), false);
  assert.match(lockedWhy(desk, p, t, s1)!, /Risk dashboard/);
  p.acks[readKey("T5.1", 1)] = ["top", "still"];
  assert.match(lockedWhy(desk, p, t, s1)!, /opening line/);
  p.answers[lineKey("T5.1", 1)] = "We treat R-16-HQ-16 first: it still scores 20, Critical, because its firewall rule does not work.";
  assert.equal(stepAnswered(desk, p, t, s1), true);
  p.acks[readKey("T5.1", 1)] = [];
  p.done["T5.1-1"] = "2026-12-01T00:00:00Z" as never;
  assert.equal(stepAnswered(desk, p, t, s1), true, "done before the reading existed: still done");
  assert.equal(activeAsk(desk, p, here), undefined);
  read.asks = asks;
}
for (const d of Object.values(DASHES)) assert.ok(d.from.length && d.from.every((t) => desk.tasks[t]), `${d.id}: its tasks`);
assert.equal(new Set(dashById("controls")!.from).size, new Set(cs0().map((c) => c.task)).size, "every sprint fills the controls dashboard");

// Everything handed in: nothing is lost.
const p = all(desk.order), cs = controls(desk, p);
assert.equal(cs.length, 93);
assert.equal(new Set(cs.map((c) => c.id)).size, 93, "each control once");
assert.deepEqual(controlBars(cs).map((b) => total(b.parts)), [37, 8, 14, 34]);
assert.equal(sum(maturityBars(cs)), 93);
const e = evidenceSplit(cs);
assert.equal(e.with.length + e.without.length, 93);
assert.equal(sum(clauseBars(desk, p).status), 25);
assert.equal(total(clauseBars(desk, p).level), 24, "6.1.2's level comes from step 4's decision, which this learner has not made");
assert.deepEqual(supplierBars(desk, p).map((b) => total(b.parts)), [8, 8, 8]);
assert.deepEqual(findingBars(desk, p).map((b) => total(b.parts)), [20, 10, 12, 25, 9]);
assert.equal(total(actions(desk, p)), 9);
assert.equal(risks(desk, p).length, 18);
assert.equal(measures(desk, p).length, 5);
assert.equal(total(group(risks(desk, p).map((r) => riskRow(r, "before")), RATINGS)), 18);

// The sentence under a chart.
const row = (status: string): Row => ({ id: "", title: "", status, tone: "none" });
assert.equal(say(group([row("Falls short"), row("Missing"), row("Missing")], ["Falls short"])), "1 falls short and 2 missing");
assert.equal(say(group([row("Gap"), row("Gap"), row("Good practice")], ["Good practice"])), "1 good practice and 2 gaps");
assert.equal(say([]), "none");

// No answer key is read: the module takes the desk, the progress and the registers, and nothing else.
const src = readFileSync(join(import.meta.dirname, "dash.ts"), "utf8");
assert.deepEqual([...src.matchAll(/from "(.+?)"/g)].map((m) => m[1]).sort(), ["./model", "./names", "./progress", "./registers"]);
console.log("dash ok");
