// The landing page's figures and its one real step (landing-data.ts) against the course content they were taken from.
// Run: npx tsx src/components/landing/landing-data.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FLOW, STORY, TOTAL_STEPS, TOTAL_TASKS, WEEK_STEPS, WEEK_THEMES } from "./landing-data";

type Step = { n: number; t: string; kind: string; opt: string[] | null };
type Task = { id: string; week: number; title: string; owner: string; steps: Step[] };
const desk = JSON.parse(readFileSync("public/desk/sample.json", "utf8")) as { weeks: { n: number; th: string }[]; tasks: Record<string, Task> };
const tasks = Object.values(desk.tasks);

assert.deepEqual(WEEK_STEPS, desk.weeks.map((w) => tasks.filter((t) => t.week === w.n).reduce((n, t) => n + t.steps.length, 0)));
assert.deepEqual(WEEK_THEMES, desk.weeks.map((w) => w.th));
assert.equal(TOTAL_STEPS, tasks.reduce((n, t) => n + t.steps.length, 0));
assert.equal(TOTAL_TASKS, tasks.length);

const story = desk.tasks[STORY.task];
const step = story.steps[STORY.step - 1];
assert.equal(STORY.taskTitle, story.title);
assert.equal(STORY.owner, story.owner);
assert.equal(STORY.steps, story.steps.length);
assert.deepEqual(STORY.options, step.opt);
assert.ok(step.t.includes(STORY.question.replace(". What do you do?", "")));
// the page must never carry the answer: the data holds the options and nothing that ranks them
assert.ok(!("best" in STORY) && !("answer" in STORY));

const flow = desk.tasks[FLOW.task];
assert.equal(FLOW.steps, flow.steps.length);
FLOW.work.forEach(([n, , title], i) => { assert.equal(n, flow.steps[i].n); assert.ok(flow.steps[i].t.endsWith(title)); });
console.log("landing-data: ok");
