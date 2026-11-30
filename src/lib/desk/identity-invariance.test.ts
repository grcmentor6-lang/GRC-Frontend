// Every learner sees the same desk in their own names (names.ts): two organisation names from pools of nine, their
// mentee ID, and the programme calendar from their start date. The content and the answer keys stay canonical. Two
// failures are silent and have shipped (T3.2 step 3, 30 Nov 2026): code that compares content with a canonical name,
// and text a function builds from a canonical literal at render time (localizable reaches only stored strings).
// This test holds every identity to the canonical one:
//  1. all 81 name pairs × other mentee IDs × other start dates: every string of the desk content maps to the learner
//     and back unchanged, and no canonical name, ID or calendar phrase is left in what a renamed learner sees;
//  2. every function a register runs at render (notes, drafts, options, derived values, checks, row tests), called on
//     the learner's own desk, returns exactly the canonical result in the learner's names, and the STUDY / LADDER
//     row tests pick the same rows.
// Run: npx tsx src/lib/desk/identity-invariance.test.ts
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CANONICAL, CANONICAL_START, deepMap, setDeskIdentity, swapper, type DeskIdentity } from "./names";
import { onCalendar, type Desk } from "./model";
import type { Progress } from "./progress";
import { REGISTERS, STUDY, BRIEFS } from "./registers";
import { STEP_GUIDES } from "@/components/desk/step-guides";
import { DECISION_CONTEXT } from "./decision-context";

const ROOT = join(import.meta.dirname, "../../..");
const POOL_A = [["GlobalConnect Customer Solutions", "GlobalConnect"], ["Corvane Customer Solutions", "Corvane"], ["Talvo Contact Services", "Talvo"], ["Ostrell CX Partners", "Ostrell"], ["Quilmere Customer Care", "Quilmere"], ["Brenvik Support Services", "Brenvik"], ["Kestrava Contact Group", "Kestrava"], ["Larumo Customer Solutions", "Larumo"], ["Pellacor Contact Services", "Pellacor"]];
const POOL_B = [["LearnTech Educational Solutions", "LearnTech"], ["Scholaro Educational Solutions", "Scholaro"], ["Brightquill Learning", "Brightquill"], ["Tavora Education Technologies", "Tavora"], ["Edunexa Learning Solutions", "Edunexa"], ["Corlio Learning Systems", "Corlio"], ["Mindrift Education", "Mindrift"], ["Pavora Learning Technologies", "Pavora"], ["Velora Educational Solutions", "Velora"]];
// The pools are backend/app/services/desk_identity.py's; a drift there fails test_desk_identity's twin of this check.
const org = (key: "A" | "B", [name, short]: string[]) => ({ key, name, short, domain: `${short.toLowerCase()}.example` });
const who = (a: number, b: number, menteeId = "M2606-00042", start?: string): DeskIdentity => ({ menteeId, orgs: [org("A", POOL_A[a]), org("B", POOL_B[b])], ...(start ? { start } : {}) });

// ---- 1. The whole content, every identity.
const files: string[] = [];
const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(json|md|txt|csv|html)$/.test(n)) files.push(p); } };
walk(join(ROOT, "public/desk"));
for (const n of readdirSync(join(ROOT, "src/lib/desk"))) if (n.endsWith(".json")) files.push(join(ROOT, "src/lib/desk", n));
const strings: string[] = [];
const collect = (v: unknown, seen = new WeakSet<object>()): void => {
  if (typeof v === "string") strings.push(v);
  else if (v && typeof v === "object" && !seen.has(v)) { seen.add(v); for (const x of Object.values(v)) collect(x, seen); }
};
for (const f of files) strings.push(readFileSync(f, "utf8"));
collect([REGISTERS, STUDY, BRIEFS, STEP_GUIDES, DECISION_CONTEXT]);
const corpus = strings.join("\u0000");
const canonTerms = ["GlobalConnect", "LearnTech", "globalconnect.example", "learntech.example", CANONICAL.menteeId];
const word = (t: string) => new RegExp(`(?<![A-Za-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`);
for (const t of ["GlobalConnect", "LearnTech", CANONICAL.menteeId]) assert.ok(word(t).test(corpus), `the content no longer names ${t}: this test checks nothing`);

const starts = [undefined, "2026-11-04", "2027-03-01", "2026-08-31"];
let checked = 0;
for (let a = 0; a < POOL_A.length; a++)
  for (let b = 0; b < POOL_B.length; b++)
    for (const start of a === 1 && b === 6 ? starts : [undefined, starts[1]]) {
      const id = who(a, b, "M2606-00042", start);
      const mine = swapper(CANONICAL, id)(corpus);
      assert.equal(swapper(id, CANONICAL)(mine), corpus, `${POOL_A[a][1]}/${POOL_B[b][1]}${start ? ` from ${start}` : ""}: content does not map back to itself`);
      const left = canonTerms.filter((t, i) => (i % 2 === 0 ? a : b) !== 0 || i === 4).filter((t) => word(t).test(mine));
      assert.deepEqual(left, [], `${POOL_A[a][1]}/${POOL_B[b][1]}: canonical names left after the swap`);
      checked++;
    }

// ---- 2. Every render-time function of the registers, on the learner's own desk.
const sample = JSON.parse(readFileSync(join(ROOT, "public/desk/sample.json"), "utf8")) as Desk;
const P = { done: {}, picks: {}, answers: {}, submitted: {}, msgs: {}, acks: {}, grids: {}, logs: {}, decisions: {}, rowChecks: {} } as unknown as Progress;
const tryIt = (f: () => unknown): unknown => { try { return f(); } catch (e) { return `threw ${(e as Error).message}`; } };

function snapshot(desk: Desk): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, reg] of Object.entries(REGISTERS)) {
    const o: Record<string, unknown> = { rows: reg.rows.map((r) => [...r]) };
    for (const [n, f] of Object.entries(reg.note ?? {})) o[`note ${n}`] = tryIt(() => f(desk, P));
    for (const [n, f] of Object.entries(reg.draft ?? {})) o[`draft ${n}`] = tryIt(() => f(desk, P));
    for (const n of reg.on) o[`awaitingNote ${n}`] = tryIt(() => reg.awaitingNote?.(desk, n));
    for (const [n, spec] of Object.entries(reg.checklist ?? {})) o[`checks ${n}`] = tryIt(() => spec.checks?.());
    reg.rows.forEach((r0, ri) => {
      const r = r0.map(String);
      const row: Record<string, unknown> = { mine: tryIt(() => reg.mine(r, desk)) };
      reg.cols.forEach((c, ci) => {
        if (typeof c.opts === "function") { const f = c.opts; row[`opts ${ci}`] = tryIt(() => f(desk, r, 0, P)); }
        if (typeof c.date === "function") { const f = c.date; row[`date ${ci}`] = tryIt(() => f(r)); }
      });
      if (reg.grow?.drop) { const d = reg.grow.drop; row.drop = tryIt(() => [d.bad(r, desk), d.why(desk)]); }
      for (const [n, spec] of Object.entries(reg.checklist ?? {}))
        for (const [k2, f] of Object.entries(spec.aside ?? {})) row[`aside ${n} ${k2}`] = tryIt(() => f(r, desk));
      for (const [ci, c] of Object.entries(reg.cells ?? {})) row[`cells ${ci}`] = tryIt(() => [c.fix(r[+ci] ?? "", r, desk, ri, 0), c.hint(r, desk, ri, 0)]);
      for (const [ci, f] of Object.entries(reg.awaiting ?? {})) row[`awaiting ${ci}`] = tryIt(() => f(r, ri, 0));
      for (const [n, f] of Object.entries(reg.only ?? {})) row[`only ${n}`] = tryIt(() => f(r, P));
      for (const [ci, d] of Object.entries(reg.derived ?? {})) row[`derived ${ci}`] = tryIt(() => [d.value((c) => r[c] ?? "", P), d.waits?.((c) => r[c] ?? "")]);
      if (reg.consistency) { const c = reg.consistency; row.consistency = tryIt(() => [c.bad(r, desk), c.why(r, desk)]); }
      o[`row ${ri}`] = row;
    });
    out[k] = o;
  }
  for (const [task, steps] of Object.entries(STUDY))
    for (const [n, prompts] of Object.entries(steps)) {
      const reg = Object.values(REGISTERS).find((r) => r.on.includes(+n) && Object.keys(REGISTERS).some((k) => (k === task || k.startsWith(`${task} `)) && REGISTERS[k] === r));
      for (const q of prompts) if (q.row && reg) out[`study ${task}-${n} ${q.id}`] = reg.rows.map((r) => tryIt(() => q.row!(r.map(String))));
    }
  return out;
}

const canonSnap = snapshot(sample);
const threw = JSON.stringify(canonSnap).match(/"threw [^"]*"/g) ?? [];
for (const [a, b] of [[1, 6], [8, 8], [2, 3], [5, 1]]) {
  const id = who(a, b, "M2611-00007");
  setDeskIdentity(id);
  const desk = onCalendar(deepMap(sample, swapper(CANONICAL, id)), CANONICAL_START);
  const want = deepMap(canonSnap, swapper(CANONICAL, id));
  const got = snapshot(desk);
  for (const k of Object.keys(want)) assert.deepEqual(got[k], want[k], `${POOL_A[a][1]}/${POOL_B[b][1]}: ${k} differs from the canonical desk in the learner's names`);
  setDeskIdentity(null);
}
// ---- 3. Everything stored is reached: with a renamed learner set, no canonical name is left in any guide card,
// decision context, register, question or brief (a module that forgets `localizable` leaves its text canonical).
{
  const id = who(1, 6, "M2611-00007");
  setDeskIdentity(id);
  const leaf: string[] = [];
  const grab = (v: unknown, seen = new WeakSet<object>()): void => {
    if (typeof v === "string") leaf.push(v);
    else if (v && typeof v === "object" && !seen.has(v)) { seen.add(v); for (const x of Object.values(v)) grab(x, seen); }
  };
  grab([REGISTERS, STUDY, BRIEFS, STEP_GUIDES, DECISION_CONTEXT]);
  const left = leaf.filter((s) => canonTerms.some((t) => word(t).test(s)));
  setDeskIdentity(null);
  assert.deepEqual(left.map((s) => s.slice(0, 120)), [], "stored desk text still in canonical names for a renamed learner");
}
console.log(`identity invariance ok: ${checked} identities over ${(corpus.length / 1e6).toFixed(1)} MB of content; ${Object.keys(canonSnap).length} registers and questions run under 4 renamed identities${threw.length ? ` (${threw.length} calls threw on the bare progress, compared as such)` : ""}`);
