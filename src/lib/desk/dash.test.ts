// The dashboards (dash.ts, dash-effects.ts): they count the learner's own cells and nothing else, name no row of a task
// still open, and each step moves only its own gauge. The learner here picks from each column's own list, so this needs no answer key and reads none.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DASHES, DASH_READS, activeAsk, lineChecks, lineKey, lineOk, readKey, RATINGS, WAITING, actions, clauseBars, controls, controlBars, counted, dashById, ratedYet, treatedYet, evidenceSplit, findingBars, group, maturityBars, measures, risks, riskRow, say, supplierBars, total, type Bar, type Row } from "./dash";
import { EFFECTS, EMPTY, GAUGES, asOf, stepEffect, taskEffects } from "./dash-effects";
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

// Nothing written yet: every dashboard is open on the office as it stands, every count is empty, and the scores a step asks for are held.
const blank = { done: {}, picks: {}, answers: {}, submitted: {}, msgs: {}, acks: {}, grids: {}, logs: {}, decisions: {}, rowChecks: {}, guides: {} } as unknown as Progress;
assert.ok(!ratedYet(blank) && !treatedYet(blank));
assert.equal(sum(supplierBars(desk, blank)) + total(actions(desk, blank)) + measures(desk, blank).length, 0, "no counts before any work");
// Rows given as worked examples of the office's own work are counted from the start; nothing else is.
const GIVEN: Record<string, number> = { "clause-status": 2, "clause-level": 2, vulnerabilities: 1, settings: 1, "risk-before": 15, "risk-after": 15 };
assert.equal(sum(findingBars(desk, blank)), 0);
assert.ok(controls(desk, blank).every((c) => c.status === WAITING && c.level === WAITING && !c.evidence), "no control status before it is given");
assert.ok(risks(desk, blank).every((r) => !r.mine), "the learner's own risks wait for their scores");
for (const [k, g] of Object.entries(GAUGES)) {
  const ps = g.parts(desk, blank);
  assert.equal(total(ps.filter((x) => x.tone !== "todo")), GIVEN[k] ?? 0, `${k}: ${say(ps)} before any work`);
}

// Work not handed in is counted, and never named: the names are what a later step may ask for.
const none = all([]);
for (const [k, g] of Object.entries(GAUGES)) for (const x of g.parts(desk, none)) for (const r of x.rows) assert.ok(r.held || /^risk-(before|after)$/.test(k), `${k}: ${r.id} is named before its task is handed in`);
for (const b of [...controlBars(controls(desk, none)), ...clauseBars(desk, none).status, ...supplierBars(desk, none), ...findingBars(desk, none)]) for (const x of b.parts) for (const r of x.rows) assert.ok(r.held, `${b.label}: ${r.id} is named too early`);

// Each task fills its own part and nobody else's.
for (const id of desk.order) {
  const p = all([id]);
  p.grids = Object.fromEntries(Object.entries(p.grids!).filter(([k]) => k.startsWith(`${id}|`)));
  assert.ok(controls(desk, p).every((c) => c.status === WAITING || c.task === id), `${id}: only its own controls are counted`);
  for (const b of findingBars(desk, p)) assert.equal(!!b.waits, b.sub !== id, `${id}: ${b.label} waits for ${b.sub}`);
  assert.equal(actions(desk, p).length > 0, id === "T12.1", `${id}: the tracker`);
}

// Before and after (dash-effects.ts), for a learner who has done everything: the hardest case, since all the answers exist.
assert.equal(Object.keys(EFFECTS).length, 99);
{
  const p = all(desk.order);
  for (const [k, e] of Object.entries(EFFECTS)) {
    const [t, n] = k.split("-"), s = desk.tasks[t]?.steps[Number(n) - 1];
    assert.ok(s, `${k}: a real step`);
    assert.ok(!/[—§]/.test(e.why), `${k}: plain punctuation`);
    const x = stepEffect(desk, p, t, Number(n))!, count = (ps: typeof x.before) => total(ps);
    assert.equal(count(x.before), count(x.after), `${k}: both bars are the same set`);
    // What the step itself writes is never in its "before": taking the step's own cells away changes nothing there.
    const b = asOf(desk, p, t, Number(n), false), a = asOf(desk, b, t, Number(n), false);
    assert.deepEqual(GAUGES[e.gauge].parts(desk, b), GAUGES[e.gauge].parts(desk, a), `${k}: before is before`);
    // Nor is any later task's work in its "after".
    const later = desk.order.slice(desk.order.indexOf(t) + 1), after = asOf(desk, p, t, Number(n), true);
    assert.ok(!Object.keys(after.grids!).some((g) => later.includes(g.split("|")[0])), `${k}: after holds no later work`);
  }
  // A step not yet started: its after says exactly what its before says.
  const at = asOf(desk, p, "T4.1", 5, false), x = stepEffect(desk, at, "T4.1", 5)!;
  assert.deepEqual(x.before, x.after);
  assert.ok(x.changes.every((c) => c.before === c.after) && x.changes.some((c) => c.name === WAITING));
}
assert.ok(EMPTY);

// The steps the charts could answer: the bands are asked in T4.1, the statuses in T12.1.
// Both are open, so what a step works out is held until that step is complete, even with the cells already filled in.
{
  const at = (t: string, n: number) => {
    const p = all(desk.order), i = desk.order.indexOf(t);
    p.submitted = Object.fromEntries(desk.order.slice(0, i).map((x) => [x, "2026-12-01T00:00:00Z"])) as never;
    p.done = Object.fromEntries(desk.tasks[t].steps.filter((s) => s.n < n).map((s) => [`${t}-${s.n}`, "2026-12-01T00:00:00Z"])) as never;
    return p;
  };
  assert.ok(!ratedYet(at("T4.1", 1)) && ratedYet(at("T4.1", 2)), "T4.1 step 1 asks for the bands");
  assert.ok(!treatedYet(at("T4.2", 5)) && treatedYet(at("T4.2", 6)));
  assert.equal(total(actions(desk, counted(desk, at("T12.1", 1)))), 0, "T12.1 step 1 asks for the statuses");
  for (const [k, e] of Object.entries(EFFECTS)) {
    const [t, m] = k.split("-"), n = Number(m), g = GAUGES[e.gauge];
    const here = counted(desk, at(t, n)), sizes = (q: Progress) => g.parts(desk, q).map((x) => [x.name, x.rows.length]);
    assert.deepEqual(sizes(here), sizes(asOf(desk, at(t, n), t, n, false)), `${k}: its dashboard shows before until it is complete`);
    assert.deepEqual(sizes(counted(desk, at(t, n + 1))), sizes(asOf(desk, at(t, n + 1), t, n, true)), `${k}: and after once it is`);
  }
  // A task shows one picture a dashboard, and its before holds none of its own work.
  for (const t of desk.order) {
    const es = taskEffects(desk, all(desk.order), t);
    assert.equal(new Set(es.map((e) => e.gauge.dash)).size, es.length, `${t}: one gauge a dashboard`);
    assert.equal(es.length > 0, Object.keys(EFFECTS).some((k) => k.startsWith(`${t}-`)), t);
    for (const e of es) assert.deepEqual(e.before.map((x) => x.rows.length), e.gauge.parts(desk, asOf(desk, all(desk.order), t, 1, false)).map((x) => x.rows.length), `${t}: before`);
  }
}

// A step reads a dashboard only once it is open by then, and never the step that asks what it would show.
for (const [at, read] of Object.entries(DASH_READS)) {
  const [t, n] = at.split("-");
  assert.ok(desk.tasks[t]?.steps[Number(n) - 1], `${at}: a real step`);
  const by = all(desk.order.slice(0, desk.order.indexOf(t)));
  for (let i = 1; i < Number(n); i++) by.done[`${t}-${i}`] = "2026-12-01T00:00:00Z" as never;
  for (const a of read.asks) assert.ok(dashById(a.dash)!.id !== "risk" || (ratedYet(by) && treatedYet(by)), `${at}: the scores it asks about are drawn by then`);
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

// Everything handed in: nothing is lost, and a step's gauge and the dashboard's own chart count the same rows.
const p = all(desk.order), cs = controls(desk, p);
for (const [i, k] of (["walkthrough", "vulnerabilities", "settings", "changes", "review-class"] as const).entries()) assert.equal(total(GAUGES[k].parts(desk, p)), total(findingBars(desk, p)[i].parts), `${k}: the gauge and the chart agree`);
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
assert.deepEqual([...src.matchAll(/from "(.+?)"/g)].map((m) => m[1]).sort(), ["./model", "./names", "./progress", "./registers", "@/components/ui/icon"]);
console.log("dash ok");
