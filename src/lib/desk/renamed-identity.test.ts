// A learner whose organisations are renamed (names.ts) must find the same cells right as the canonical learner: every
// click-the-cell question (STUDY) has its answer row, and every register sees the same rows as the learner's own.
// The content is rewritten in place to the learner's names, so code comparing a row with a fixed canonical name
// silently never matched (T3.2 step 3, 30 Nov 2026: "Thessary" on screen, "LearnTech" in the check).
// Run: npx tsx src/lib/desk/renamed-identity.test.ts
import assert from "node:assert/strict";
import { setDeskIdentity } from "./names";
import type { Desk } from "./model";
import { REGISTERS, STUDY, regOf } from "./registers";

const ME = {
  menteeId: "M2606-00001",
  orgs: [
    { key: "A" as const, name: "Corvane Customer Solutions", short: "Corvane", domain: "corvane.example" },
    { key: "B" as const, name: "Thessary Educational Solutions", short: "Thessary", domain: "thessary.example" },
  ],
};
const desk = { mentee: "M2610-00001", tasks: {}, order: [], tp: {} } as unknown as Desk;

function snapshot() {
  const study: Record<string, number> = {};
  for (const [task, steps] of Object.entries(STUDY))
    for (const [n, prompts] of Object.entries(steps)) {
      const reg = regOf(task, Number(n));
      if (!reg || reg.grow) continue;
      for (const q of prompts) if (q.row) study[`${task}-${n} ${q.id}`] = reg.rows.filter((r) => q.row!(r.map(String))).length;
    }
  const mine: Record<string, number> = {};
  for (const [k, reg] of Object.entries(REGISTERS)) {
    try { mine[k] = reg.rows.filter((r) => reg.mine(r, desk)).length; } catch { /* needs a real desk: not compared */ }
  }
  return { study, mine };
}

const canon = snapshot();
for (const [k, n] of Object.entries(canon.study)) assert.ok(n > 0, `${k}: no row answers it even for the canonical learner`);
setDeskIdentity(ME);
const renamed = snapshot();
setDeskIdentity(null);
assert.deepEqual(renamed.study, canon.study, "a click-the-cell question finds a different row for a renamed learner");
assert.deepEqual(renamed.mine, canon.mine, "a register sees different rows as the learner's own for a renamed learner");
console.log(`renamed identity ok: ${Object.keys(canon.study).length} questions, ${Object.keys(canon.mine).length} registers`);
