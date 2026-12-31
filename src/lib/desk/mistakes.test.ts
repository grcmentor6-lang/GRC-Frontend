// The mentor portal's red flags: a mistake shows on its step, message or lab, and one put right later still does.
// Run: npx tsx src/lib/desk/mistakes.test.ts
import assert from "node:assert/strict";
import { firstTry, labWrong, messageWrong, stepWrong } from "./mistakes";
import type { Step, Task } from "./model";
import type { Progress } from "./progress";

const p = (x: Partial<Progress>) => ({ done: {}, picks: {}, answers: {}, submitted: {}, msgs: {}, acks: {}, grids: {}, logs: {}, decisions: {}, ...x }) as Progress;
const task = { id: "T4.1" } as Task;
const s = { n: 1, did: "T4.1-D1", kind: "pick", title: "", w: "", o: "" } as unknown as Step;
const no = { pick: "A", best: "B", correct: false, why: "", options: null, reviewed: true };

assert.equal(stepWrong(p({}), task, s), null);
assert.equal(stepWrong(p({ decisions: { "T4.1-D1": no } }), task, s), "Wrong answer");
// Right on the second try: the first was wrong, so the step keeps its flag and the score's count.
const tried = p({ rowTries: { "T4.1-1": { n: 1, rows: [["A", "x", "x", true], ["B", "x", "y", true], ["C", "x", "z", false]] } } });
assert.deepEqual(firstTry(tried, "T4.1-1"), [true, false, false]);
assert.equal(stepWrong(tried, task, s), "2 rows wrong");
// Settled right at once, or a row that could not be scored: no flag.
assert.equal(stepWrong(p({ rowChecks: { "T4.1-1": { rows: { A: { pick: "x", best: "x", correct: true, why: "" }, B: { pick: "x", best: "", correct: null, why: "" } } } } }), task, s), null);
assert.equal(messageWrong(p({ decisions: { M1: no } }), "M1"), "Wrong reply");
assert.equal(messageWrong(p({}), "M1"), null);
assert.equal(labWrong(undefined), null);
assert.equal(labWrong({ parts: { a: { correct: true, misses: 1 }, b: { rows: { x: { pick: "p", best: "q", correct: false, why: "" } } } } }), "1 wrong try, 1 row wrong");
console.log("mistakes: ok");
