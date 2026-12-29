// Run: npx tsx src/lib/desk-pace.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handIns, stepPace } from "./desk-pace";
import { planOf } from "./desk-plan";
import type { Desk } from "./desk/model";
import { EMPTY } from "./desk/progress-sync";

const desk: Desk = JSON.parse(readFileSync("public/desk/sample.json", "utf8"));
const start = new Date(2026, 9, 5);
const day = (n: number, h = 12) => new Date(2026, 9, 5 + n, h).toISOString();
const [a, b] = desk.order, all = desk.order.flatMap((id) => desk.tasks[id].steps.map((s) => `${id}-${s.n}`));

// The plan's bars add up to every step of the programme; the done bars and the undated steps to the steps done.
const done = Object.fromEntries(all.slice(0, 6).map((k) => [k, true]));
const days = [{ step: all[0], at: day(-3) }, { step: all[1], at: day(0, 0) }, { step: all[2], at: day(6, 23) }, { step: all[3], at: day(7, 0) }, { step: all[4], at: day(400) }, { step: "T99.9-1", at: day(1) }];
const r = stepPace(desk, { ...EMPTY, done }, start, days);
assert.equal(r.weeks.reduce((n, w) => n + w.planned, 0), all.length);
assert.equal(r.done, 6);
assert.equal(r.undated, 1, "a step the server has no date for is said, not drawn");
assert.deepEqual([r.weeks[0].done, r.weeks[1].done, r.weeks[desk.weeks.length - 1].done], [3, 1, 1], "before the start is week 1, day 7 is week 2, long after is the last week");
assert.equal(r.weeks.reduce((n, w) => n + w.done, 0) + r.undated, r.done);

// Handed in on the due day, at any hour, is on time; the next day is late; the rest is still to do.
const due = (id: string, plus: number, h: number) => new Date(2026, 9, 5 + desk.tasks[id].dueDay + plus, h).toISOString();
const p = { ...EMPTY, submitted: { [a]: due(a, 0, 23), [b]: due(b, 1, 0) } };
const w = handIns(desk, p, planOf(desk, p, start, true));
assert.deepEqual([w.flatMap((x) => x.onTime), w.flatMap((x) => x.late)], [[a], [b]]);
assert.equal(w.flatMap((x) => x.left).length, desk.order.length - 2);
console.log("desk-pace: ok");
