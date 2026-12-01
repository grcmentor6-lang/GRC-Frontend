// The owner's rule (22 Nov 2026): every table step's guide works ONE row with its real answer and the reasoning from the
// document, and a worked example row the guide refers to is on screen, or one click away with the guide naming that click.
// On T6.2 step 7 the tracker's worked example was folded with the 14 earlier-sprint rows and the guide never showed it (1 Dec 2026): a
// sprint tracker now keeps its row 0 in view on a working step (work-kinds.tsx `pinWorked`). docs/li101/check-hunt.md.
// Run: npx tsx src/components/desk/worked-rows.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Desk } from "../../lib/desk/model";
import { pinsWorked, regOf } from "../../lib/desk/registers";
import { STEP_GUIDES } from "./step-guides";

const web = join(import.meta.dirname, "../../..");
const raw = JSON.parse(readFileSync(join(web, "public/desk/sample.json"), "utf8"));
const desk = { ...raw, tasks: Object.fromEntries(raw.order.map((id: string) => [id, { ...raw.tasks[id], id }])) } as Desk;
const KEYS: Record<string, { rows: Record<string, { best: string }> }> = JSON.parse(readFileSync(join(web, "../backend/_seed/grc101_row_keys.json"), "utf8"));
type Card = { title?: string; body?: string; steps?: { lead?: string; text?: string }[]; tips?: { text: string }[] };
const text = (c: Card) => [c.title, c.body, ...(c.steps ?? []).flatMap((x) => [x.lead, x.text]), ...(c.tips ?? []).map((x) => x.text)].join(" | ");
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().toLowerCase();

// Keyed table steps whose guide works no row of the learner's own: the table is one row, so its answer is the step's
// whole answer (an example on another office or on the worked row instead), or the row is the worked example itself.
const ONE_ROW = new Set(["F1.3-4", "F2.1-4", "T12.1-4", "T4.2-10", "T5.2-7", "T5.2-8", "T6.1-7", "T6.1-8", "T8.1-4"]);

const bad: string[] = [];
let steps = 0, pinned = 0;
for (const t of desk.order)
  for (const s of desk.tasks[t].steps) {
    const reg = regOf(t, s.n);
    if (!reg || !reg.steps[s.n]?.length) continue;
    steps++;
    const id = `${t}-${s.n}`;
    const guide = (STEP_GUIDES[id] ?? []) as Card[];
    const worked = reg.rows.filter((r) => !reg.mine(r, desk)).length;
    const tracker = reg.code.startsWith("CIT-S");
    if (tracker && !(reg.rows[0] && !reg.mine(reg.rows[0], desk) && reg.rows[0][0] === desk.orgs.B.name)) bad.push(`${id}: the tracker's row 0 is not the worked example`);
    // The first worked row is on screen when the step opens, with no click (owner, 1 Dec 2026: F1.3 step 2, T5.1 step 6,
    // T5.2 step 2 and T8.2 step 1 opened with every worked row folded while the panel said "the grey rows are worked
    // examples"). work-kinds.tsx pins row 0 and writes the panel's sentence from the same `pinsWorked`, so: wherever a
    // worked row holds a value in a column the step fills, row 0 is such a row; and no guide says it is folded.
    const example = reg.rows.some((r) => !reg.mine(r, desk) && reg.steps[s.n].some((ci) => !!r[ci]));
    if (!tracker && example && !pinsWorked(reg, desk, s.n)) bad.push(`${id}: ${reg.code} has a worked row for this step's columns and its first row is not one, so none is shown`);
    if (!tracker && pinsWorked(reg, desk, s.n)) pinned++;
    for (const c of guide) if (!tracker && pinsWorked(reg, desk, s.n) && /folded|Show the \d+ worked rows?\b/.test(text(c))) bad.push(`${id}: "${c.title}" says the worked row is folded; it is shown`);
    // A card that says the worked example is there must say how to open it where it folds (a sheet that is not a tracker).
    for (const c of guide) {
      const tx = text(c);
      if (!tracker && worked > 0 && /first row is a .*worked example|Row [a-z]\) is worked/i.test(tx) && !tx.includes(`Show the ${worked} worked row${worked > 1 ? "s" : ""}`))
        bad.push(`${id}: "${c.title}" points at the worked example, folded on this step, and not at **Show the ${worked} worked row${worked > 1 ? "s" : ""}**`);
    }
    // A keyed step's guide works a row with an answer the key holds.
    const k = KEYS[id];
    if (!k || ONE_ROW.has(id)) continue;
    const card = guide.find((c) => /(, worked|worked case)$/i.test(c.title ?? ""));
    if (!card) { bad.push(`${id}: no worked-row card`); continue; }
    const bolds = [...text(card).matchAll(/\*\*([^*]+)\*\*/g)].map((m) => plain(m[1]));
    const answers = Object.values(k.rows).flatMap((r) => [plain(String(r.best)), ...String(r.best).split(" · ").map(plain)]);
    const dates = answers.flatMap((a) => (/^\d{4}-\d{2}-\d{2}$/.test(a) ? [new Date(`${a}T00:00:00Z`).toUTCString().slice(5, 16).replace(/ /g, "-").toLowerCase()] : []));
    // A choice is named as the learner sees it: "the T11.1 entry" for "T11.1 · Monitoring …", a date as the field shows it.
    if (!bolds.some((b) => answers.some((a) => a === b || (b.length > 3 && a.includes(b)) || a.startsWith(b.split(",")[0])) || dates.includes(b)))
      bad.push(`${id}: the worked card "${card.title}" names no answer the key holds (${bolds.slice(0, 3).join(" / ")})`);
  }
// The step panel's "grey row" sentence and the pin are written from the same test (read from the source: no DOM here).
const wk = readFileSync(join(web, "src/components/desk/work-kinds.tsx"), "utf8");
assert.ok(wk.includes("pinsWorked(reg, desk, s.n)) && ` ${reg.worked ??") && /const pinWorked = working && !checking && \(tracker \|\| \(!!s && pinsWorked\(reg, desk, s\.n\)\)\);/.test(wk), "work-kinds.tsx no longer pins and words the worked row from pinsWorked");
assert.ok(steps > 100, "the table steps were not read");
assert.ok(pinned >= 20, `only ${pinned} steps with a pinned worked row: pinsWorked has stopped matching`);
assert.deepEqual(bad, [], bad.join("\n"));
console.log(`worked rows ok: ${steps} table steps, ${pinned} with the first worked row pinned`);
