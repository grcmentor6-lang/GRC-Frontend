/**
 * Self-check for the desk's save queue. Run: npx tsx src/lib/desk/progress-sync.test.ts
 * ponytail: plain asserts with a stubbed fetch, as use-query.test.ts. The browser behaviour is in the walks.
 */
import assert from "node:assert/strict";

const g = globalThis as unknown as Record<string, unknown>;
const mem = new Map<string, string>();
g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
g.location = { href: "http://x/app/desk" };
let serverDoc: string | null = null;
let down = false;
let refuseWhen = "";
const patches: string[] = [];
let inFlight = 0;
let most = 0;
// GET /me/record: what the server recorded. By default the stored document's own `done` (a backfilled learner).
let record: object | null = null;
let completeStatus = 200;
const completes: string[] = [];
g.fetch = async (url: string, init: RequestInit) => {
  if (init.method === "GET") {
    if (down) throw new Error("down");
    if (String(url).includes("/me/record"))
      return new Response(JSON.stringify(record ?? { tasks: [], steps_completed: Object.keys(JSON.parse(serverDoc ?? "{}").done ?? {}) }));
    return new Response(JSON.stringify({ data: serverDoc }));
  }
  if (String(url).includes("/me/desk/decision")) {
    completes.push("decision");
    return new Response(JSON.stringify({ pick: "A", best: "A", correct: true, why: null, options: null, reviewed: false }));
  }
  if (String(url).includes("/me/desk/complete")) {
    await new Promise((r) => setTimeout(r, 20));
    completes.push(init.body as string); // on arrival, after the delay: a check sent alongside would land first
    return new Response(JSON.stringify(completeStatus === 200 ? { recorded: true } : { detail: "Complete step 2 of T5.1 first" }), { status: completeStatus });
  }
  inFlight++;
  most = Math.max(most, inFlight);
  await new Promise((r) => setTimeout(r, 20));
  inFlight--;
  if (down) throw new Error("down");
  if (init.method === "PATCH" && refuseWhen && (init.body as string).includes(refuseWhen)) return new Response(JSON.stringify({ detail: "refused" }), { status: 422 });
  if (init.method === "PATCH") patches.push(JSON.parse(init.body as string).data);
  else serverDoc = JSON.parse(init.body as string).data;
  return new Response("{}");
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { ProgressStore, clean, encode } = await import("./progress-sync");

  // A failed read leaves nothing to save over, and a retry recovers.
  down = true;
  const a = new ProgressStore("a");
  await a.load();
  assert.equal(a.status, "failed");
  a.update((p) => ({ ...p, done: { x: true } }));
  assert.equal(a.progress.done.x, undefined);
  down = false;
  // Marked as read by the desk since GRC 101 was rebuilt (li-reset.ts): an unmarked copy is marked on load, which is a save of its own.
  serverDoc = JSON.stringify({ done: { old: true }, grids: { G: { "0,0": "a" } }, answers: { "GRC101#v": "li1" } });
  await a.load();
  assert.equal(a.status, "ready");
  assert.equal(a.progress.done.old, true);

  // Fast typing: one request carrying the last value, a delete, and no whole document.
  for (let i = 0; i < 5; i++) a.update((p) => ({ ...p, answers: { ...p.answers, k: `v${i}` } }));
  a.update((p) => ({ ...p, done: {} }));
  assert.equal(a.saveState, "saving");
  await wait(1200);
  assert.equal(patches.length, 1);
  const first = JSON.parse(patches[0]);
  assert.deepEqual(first.set, { answers: { k: "v4" } });
  assert.deepEqual(first.del, { done: ["old"] });
  // Every save carries the rebuilt desk's version: without it the server drops the keys of F1.2 … T12.2 (li-reset.ts).
  assert.equal(first.v, "li1");
  assert.equal(a.saveState, "saved");

  // A failure keeps the value, a newer one wins the retry, and only one request is ever out.
  down = true;
  a.update((p) => ({ ...p, msgs: { m: "A" }, labCaptures: [] }));
  await wait(1100);
  assert.equal(a.saveState, "unsaved");
  a.update((p) => ({ ...p, msgs: { m: "B" } }));
  down = false;
  await wait(2200);
  assert.equal(a.saveState, "saved");
  assert.equal(most, 1);
  const last = JSON.parse(patches[patches.length - 1]);
  assert.equal(last.set.msgs.m, "B");
  assert.deepEqual(last.set.labCaptures, []);

  // Closing: under the keepalive limit now, the larger entry stays queued.
  a.update((p) => ({ ...p, answers: { ...p.answers, small: "s", big: "x".repeat(70_000) } }));
  a.flush(true);
  await wait(60);
  assert.equal(JSON.parse(patches[patches.length - 1]).set.answers.small, "s");
  assert.equal(JSON.parse(patches[patches.length - 1]).set.answers.big, undefined);
  await wait(1200);
  assert.equal(JSON.parse(patches[patches.length - 1]).set.answers.big.length, 70_000);

  // A pasted NUL or lone surrogate is taken out of the save (the server cannot store either); a real pair and ordinary text stay.
  const dirty = new Map<string, unknown>([["answers" + String.fromCharCode(0) + "k", "a" + String.fromCharCode(0) + "b" + String.fromCharCode(0xd800) + "c" + String.fromCharCode(0xd83d, 0xde00)]]);
  assert.deepEqual(JSON.parse(encode(dirty, 1)).set, { answers: { k: "abc" + String.fromCharCode(0xd83d, 0xde00) } });
  assert.deepEqual(clean({ ["x" + String.fromCharCode(0)]: ["y" + String.fromCharCode(0xdc00)] }), { x: ["y"] });
  assert.equal(JSON.parse(encode(new Map([["answers" + String.fromCharCode(0) + "k", "plain " + String.fromCharCode(92) + "u0000 text"]]), 1)).set.answers.k, "plain " + String.fromCharCode(92) + "u0000 text", "typed backslash text is kept");

  // A save the server refuses for good (422) is not retried for ever: its offending key is dropped and named once, and the
  // keys bundled with it are saved, and later saves go through.
  const e = new ProgressStore("e");
  serverDoc = JSON.stringify({ answers: { "GRC101#v": "li1" } });
  await e.load();
  patches.length = 0;
  refuseWhen = "POISON";
  e.update((p) => ({ ...p, answers: { ...p.answers, good: "fine", bad: "POISON" } }));
  await wait(1300);
  assert.equal(e.saveState, "saved", "not stuck on unsaved");
  assert.deepEqual(e.dropped, ["answers" + String.fromCharCode(0) + "bad"]);
  assert.ok(patches.some((x) => JSON.parse(x).set.answers.good === "fine"), "the good key was saved");
  assert.ok(!patches.some((x) => x.includes("POISON")));
  e.update((p) => ({ ...p, answers: { ...p.answers, later: "ok" } }));
  await wait(1300);
  assert.ok(patches.some((x) => JSON.parse(x).set.answers.later === "ok"), "later saves still go");
  e.dismissDropped();
  assert.equal(e.dropped.length, 0);
  refuseWhen = "";

  // One-time move: a newer browser copy goes up and the key goes; an older one is dropped.
  mem.set("grc101.desk.v7.b", JSON.stringify({ done: { mine: true }, savedAt: 9 }));
  serverDoc = JSON.stringify({ done: {}, savedAt: 5 });
  const b = new ProgressStore("b");
  await b.load();
  assert.equal(b.progress.done.mine, true);
  assert.equal(JSON.parse(serverDoc!).done.mine, true);
  assert.equal(mem.size, 0);
  mem.set("grc101.desk.v7.c", JSON.stringify({ done: { stale: true }, savedAt: 1 }));
  const c = new ProgressStore("c");
  await c.load();
  assert.equal(c.progress.done.stale, undefined);
  assert.equal(mem.size, 0);

  // A full document: an update is the caller's copy plus a compare of the section it changed.
  const grids: Record<string, Record<string, string>> = {};
  for (let i = 0; i < 300; i++) grids[`T${i}`] = Object.fromEntries(Array.from({ length: 300 }, (_, j) => [`${j},1`, "x".repeat(20)]));
  const doc = { grids, done: Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`T-${i}`, true])) };
  serverDoc = JSON.stringify(doc);
  const d = new ProgressStore("d");
  await d.load();
  const began = performance.now();
  for (let i = 0; i < 100; i++) d.update((p) => ({ ...p, grids: { ...p.grids, T7: { ...p.grids.T7, "0,1": `v${i}` } } }));
  const ms = (performance.now() - began) / 100;
  console.log(`update on a ${(serverDoc.length / 1e6).toFixed(1)} MB document: ${ms.toFixed(3)} ms`);
  assert.ok(ms < 16);
  // What grants anything is the server's record, not the document: a claimed step, a submit and a lab the server has not
  // recorded are not shown; what it has recorded is.
  serverDoc = JSON.stringify({ answers: { "GRC101#v": "li1" }, done: { "T5.1-1": true, "T5.1-2": true, "T5.1-3": true }, submitted: { "T5.1": "2026-11-01" }, labs: { L1: { parts: {}, done: "2026-11-01" } } });
  record = { tasks: [{ task_id: "T5.1", submitted_at: null, steps_done: 1 }, { task_id: "T4.1", submitted_at: "2026-10-20T00:00:00Z", steps_done: 9 }], labs: [{ id: "L1", complete: false, done_at: null }], steps_completed: ["T5.1-1"] };
  const f = new ProgressStore("f");
  await f.load();
  assert.deepEqual(f.progress.done, { "T5.1-1": true });
  assert.deepEqual(f.progress.submitted, { "T4.1": "2026-10-20T00:00:00Z" });
  assert.equal(f.progress.labs?.L1.done, undefined);
  // steps_completed is the source: a step recorded from another device shows though this document never marked it.
  record = { tasks: [{ task_id: "T5.1", submitted_at: null, steps_done: 2 }], labs: [], steps_completed: ["T5.1-1", "T5.1-4"] };
  const k = new ProgressStore("k");
  await k.load();
  assert.deepEqual(k.progress.done, { "T5.1-1": true, "T5.1-4": true });
  record = { tasks: [{ task_id: "T5.1", submitted_at: null, steps_done: 0 }], labs: [], steps_completed: [] };
  const k2 = new ProgressStore("k2");
  await k2.load();
  assert.deepEqual(k2.progress.done, {}, "an empty list means nothing recorded, not the fallback");
  // A backend without steps_completed: each task's first steps_done steps the document marks done.
  record = { tasks: [{ task_id: "T5.1", submitted_at: null, steps_done: 2 }], labs: [] };
  const h = new ProgressStore("h");
  await h.load();
  assert.deepEqual(h.progress.done, { "T5.1-1": true, "T5.1-2": true });

  // Mark complete: shown at once, taken back with the server's reason when it refuses, kept when it records.
  completeStatus = 409;
  f.complete("step", "T5.1-3");
  assert.equal((f.progress.done as Record<string, boolean>)["T5.1-3"], true, "optimistic");
  await wait(100);
  assert.equal((f.progress.done as Record<string, boolean>)["T5.1-3"], undefined, "rolled back");
  assert.equal(f.refusal, "Step 3 of T5.1 was not marked complete: Complete step 2 of T5.1 first.");
  f.dismissRefusal();
  completeStatus = 200;
  f.complete("task", "T5.1");
  await wait(100);
  assert.ok((f.progress.submitted as Record<string, string>)["T5.1"]);
  assert.equal(f.refusal, null);
  assert.deepEqual(JSON.parse(completes[completes.length - 1]), { kind: "task", key: "T5.1" });
  // Not a refusal (the backend is down): the mark stays, and the save carries the claim for the server to record.
  completeStatus = 503;
  f.complete("lab", "L1");
  await wait(100);
  assert.ok(f.progress.labs?.L1.done);
  completeStatus = 200;
  // Order: the next step's check leaves only once the step marked before it is recorded (lib/api.ts inDeskOrder).
  const { api } = await import("../api");
  completes.length = 0;
  f.complete("step", "T5.1-2");
  await api.post("/me/desk/decision", { id: "D", pick: "A" });
  assert.deepEqual(completes.map((x) => (x === "decision" ? x : JSON.parse(x).key)), ["T5.1-2", "decision"]);
  record = null;

  console.log("PASS progress-sync");
  process.exit(0);
}
main();
