// Run: npx tsx src/lib/mentor.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inOrder, nextSession, weekNow, type Mentee } from "./mentor";
import { stepTable } from "./desk/work-table";
import { EMPTY } from "./desk/progress-sync";
import { regKey, regOf } from "./desk/registers";
import type { Desk } from "./desk/model";
import type { Progress } from "./desk/progress";

const now = Date.parse("2027-01-04T10:00:00Z");
const s = (n: number, startsAt: string) => ({ n, startsAt, joinUrl: null });
assert.equal(nextSession([s(1, "2026-12-01T09:00:00Z"), s(2, "2027-01-04T09:45:00Z")], 30, now)?.n, 2, "still running: it is the next one");
assert.equal(nextSession([s(1, "2027-01-04T09:30:00Z")], 30, now), null, "just over");
const m = (id: string, ...sessions: ReturnType<typeof s>[]) => ({ id, sessions }) as unknown as Mentee;
assert.deepEqual(inOrder([m("a"), m("b", s(1, "2027-01-09T09:00:00Z")), m("c"), m("d", s(1, "2027-01-05T09:00:00Z"))], 30, now).map((x) => x.id), ["d", "b", "a", "c"]);
const day = new Date(2027, 0, 4, 12).getTime();
assert.deepEqual([weekNow(null, day), weekNow("2027-01-05", day), weekNow("2027-01-04", day), weekNow("2026-12-28", day), weekNow("2026-10-12", day)], [null, null, 1, 2, null]);

// Every table step shows the cells its learner typed, and nothing at all before they have typed any.
const desk = JSON.parse(readFileSync(new URL("../../public/desk/sample.json", import.meta.url), "utf8")) as Desk;
let tables = 0;
for (const id of desk.order) {
  const task = desk.tasks[id];
  for (const st of task.steps) {
    const reg = regOf(id, st.n);
    if (!reg || reg.grow || reg.derived || !reg.steps[st.n]?.length) continue;
    assert.equal(stepTable(desk, EMPTY, task, st), null, `${id}-${st.n}: nothing typed, nothing shown`);
    const cells: Record<string, string> = {};
    reg.rows.forEach((_, ri) => reg.steps[st.n].forEach((ci) => (cells[`${ri},${ci}`] = `typed ${ri} ${ci}`)));
    const t = stepTable(desk, { ...EMPTY, grids: { [regKey(id, reg.code)]: cells } } as Progress, task, st);
    if (!t) continue; // its rows wait on an earlier step's answers
    assert.ok(t.r.some((r) => r.some((c) => c.startsWith("typed "))) && t.r.every((r) => r.length === t.h.length), `${id}-${st.n}`);
    tables++;
  }
}
assert.ok(tables > 10, `${tables} table steps read`);
console.log(`mentor: ok (${tables} tables)`);
