/**
 * Guide cards that could never move on, or pointed at nothing, for every learner (guide sweep, 30 Nov 2026). The browser
 * sweep that found them walks every card; these are its findings pinned where no browser is needed.
 * Run: npx tsx src/components/desk/guide-targets.test.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { guideFor, STEP_GUIDES } from "./step-guides";
import { STUDY, regOf } from "@/lib/desk/registers";

let n = 0;
for (const [k, cards] of Object.entries(STEP_GUIDES)) {
  for (const c of cards) {
    // A date cell is a DateField, which shows DD-MMM-YYYY whatever was typed: a test of its value against an ISO date is
    // never true, and Next never opens (T9.2 step 1, T10.1 step 2, T5.1 step 6). Read it with dateIs.
    const src = c.nextWhen?.toString() ?? "";
    assert.doesNotMatch(src, /\.value\s*===\s*["']\d{4}-\d{2}-\d{2}["']/, `${k} "${c.title}": compares a date cell with an ISO date`);
    n += c.nextWhen ? 1 : 0;
  }
  // The Save to 02_Working box opens only once the rows are checked: its card is passed over until then, or it lit nothing.
  const chk = cards.findIndex((c) => c.title === "Then check your answers");
  cards.forEach((c, i) => {
    if (chk >= 0 && i > chk && /^Save the packs? to 02_Working$/.test(c.title)) assert.ok(c.skip, `${k} "${c.title}": no skip while the box is not there`);
  });
  // A decision's question guide is answered in the row, which has no Mark step complete: no card may point at one there.
  if (k.endsWith("q")) {
    const g = guideFor(k, { t: "x", o: "y" }) ?? [];
    assert.ok(!g.some((c) => c.title === "Before you finish"), `${k}: a "Before you finish" card on a question guide`);
  }
}
// The skip really depends on the box: absent, passed over; present, shown.
{
  const g = STEP_GUIDES["T3.2-6"];
  const save = g.find((c) => /^Save the packs? to 02_Working$/.test(c.title))!;
  const doc = globalThis as unknown as { document?: { querySelector: (s: string) => unknown } };
  doc.document = { querySelector: () => null };
  assert.equal(save.skip!(), true, "Save card shown with no Save box");
  doc.document = { querySelector: (s: string) => (s.includes("submit") ? {} : null) };
  assert.equal(save.skip!(), false, "Save card passed over with the Save box there");
  delete doc.document;
}

// The cursor on the cell the card asks for (pointer hunt, 1 Dec 2026: T6.1 step 1 lit Sanne Bakker's row with no `pointAt`, so
// the cursor sat in the row's middle, on "Competence the role needs", while the card asked for "Records on file (HR)").
// A card waiting on a cell (a value typed or picked in it, or a cell to click in a finding step) must name that cell in
// `pointAt`; and the cell it names must be one the card's own test reads.
const STR = /"((?:[^"\\]|\\.)*)"/g;
const lits = (src: string) => [...src.matchAll(STR)].map((m) => JSON.parse(`"${m[1]}"`) as string);
let cellCards = 0;
for (const [k, cards] of Object.entries(STEP_GUIDES)) {
  const km = k.match(/^([A-Z]\d+\.\d+)-(\d+)q?$/);
  cards.forEach((c, i) => {
    // nextWhen only: every waitFor card waits on a button (a menu, Show the worked rows), whose middle is the place to tap.
    const wait = c.nextWhen?.toString() ?? "";
    const found = wait.match(/data-found="([^"]+)"/)?.[1];
    // A value read from a register cell: the "...Cell(" helpers, cellOf/cell/cit, or a row's cells read in a loop.
    const reads = /\b\w*(Cell|cell|cellOf|cit|Cit)\d*\(|\bs\d+\(|\bc\d+\(/.test(wait) && !/file-name|\bok\(/.test(wait);
    if (!found && !reads) return;
    cellCards++;
    const get = c.getEl.toString().replace(/\s+/g, " ");
    const point = c.pointAt?.toString().replace(/\s+/g, " ");
    const tag = `${k} card ${i + 1} "${c.title}"`;
    // Even when what it lights is the cell itself: without pointAt the cursor sits at the middle of the lit box, which is
    // not clipped by the table's scroller, so it stayed up off the table's edge once the cell scrolled away (T11.1 step 1).
    assert.ok(point, `${tag}: waits on a cell, lights ${get.slice(0, 90)} and has no pointAt`);
    if (reads && point) {
      const calls = point.match(/\b\w*(Cell|cell|cellOf|cit|Cit)\d*\((?:[^()]|\([^()]*\))*\)/g) ?? [];
      const w = wait.replace(/\s+/g, " ");
      // Read as written, or in a loop over a list of columns that names this one (["Party", …].every((c) => cell(c, 1))).
      const inLoop = (call: string) =>
        lits(call).some((l) => w.includes(JSON.stringify(l)) && new RegExp(call.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(JSON.stringify(l).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "\\w+")).test(w));
      for (const call of calls) assert.ok(w.includes(call) || inLoop(call), `${tag}: points at ${call}, which its Next test does not read`);
    }
    if (found && km) {
      const q = STUDY[km[1]]?.[Number(km[2])]?.find((x) => x.id === found);
      const reg = regOf(km[1], Number(km[2]));
      const row = reg && q ? reg.rows.find((r) => !q.row || q.row(r)) : undefined;
      if (!reg || !q || !row || q.col < 0) return;
      const ls = lits(point ?? get);
      const heads = reg.cols.map((x) => x.h);
      // A column named must be the answer's column; a row named must be the answer's row.
      for (const l of ls) if (heads.includes(l)) assert.equal(l, reg.cols[q.col].h, `${tag}: points at column "${l}", the answer is in "${reg.cols[q.col].h}"`);
      const ident = row[reg.ident?.[0] ?? 0];
      const rowLits = ls.filter((l) => !heads.includes(l));
      if (rowLits.length) assert.ok(rowLits.some((l) => ident.startsWith(l) || l.includes(ident)), `${tag}: points at row ${rowLits.join(", ")}, the answer is in "${ident}"`);
    }
  });
}
// A card that waits for values says which (owner, 1 Dec 2026, many times over: "Choose that file in F and that next action
// in G" named neither; the values were on the card before, already passed). Every value the card's Next test compares a
// cell with is in the card's own words, as the learner sees it in the list; and the card never says "that" or "those" for
// a value or a row. Read from the test's source: a literal compared with ===, startsWith, endsWith, includes, a regular
// expression, or dateIs (shown as the date field shows it, DD-MMM-YYYY).
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const shownDate = (iso: string) => `${iso.slice(8, 10)}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;
const said = (c: { title: string; body: string; steps?: { lead: string; text?: string }[]; tips?: { text: string }[] }) =>
  [c.body, ...(c.steps ?? []).flatMap((x) => [x.lead, x.text ?? ""]), ...(c.tips ?? []).map((x) => x.text)].join(" ").replace(/\*\*/g, "").replace(/\s+/g, " ");
/** The values a Next test compares cells with, each as the card must show it. */
export const dictated = (src: string): string[] => {
  const w = src.replace(/\s+/g, " ");
  const out: string[] = [];
  for (const m of w.matchAll(/===\s*"((?:[^"\\]|\\.)*)"/g)) out.push(JSON.parse(`"${m[1]}"`));
  for (const m of w.matchAll(/\.(?:startsWith|endsWith|includes)\("((?:[^"\\]|\\.)*)"\)/g)) out.push(JSON.parse(`"${m[1]}"`));
  for (const m of w.matchAll(/dateIs\((?:[^()]|\([^()]*\))*,\s*"(\d{4}-\d{2}-\d{2})"\)/g)) out.push(shownDate(m[1]));
  for (const m of w.matchAll(/\/\^?((?:[^\/\\]|\\.)+?)\$?\/\.test\(/g)) out.push(...m[1].split(".*").map((x) => x.replace(/\\(.)/g, "$1")));
  // A file is named by what follows the learner's own mentee ID; a long option by its words before a dash.
  return out.map((v) => v.replace(/^_/, "").split(" — ")[0].trim()).filter((v) => v && v !== "true");
};
let dictating = 0;
const unnamed: string[] = [];
for (const [k, cards] of Object.entries(STEP_GUIDES)) {
  cards.forEach((c, i) => {
    const wait = c.nextWhen?.toString() ?? "";
    if (!/\b\w*(Cell|cell|cellOf|cit|Cit)\d*\(|\bs\d+\(|\bc\d+\(/.test(wait) || /file-name|\bok\(/.test(wait)) return;
    const text = said(c), tag = `${k} card ${i + 1} "${c.title}"`;
    const vague = text.match(/\b(that|those) (file|issue|statement|source|status|action|next action|line|response|objective|fix|obligation|path|rows?|values?|options?|one|two|three|four|five|six|cells?|level|date|reason|route|answer|class|owner|role)\b/i);
    if (vague) unnamed.push(`${tag}: says "${vague[0]}" where it must name it`);
    const vals = dictated(wait);
    // Built by fillRow (step-guides.ts), which writes the text and the test from one list: one named step per cell.
    if (wait.startsWith("fillRow:")) {
      dictating++;
      assert.equal(c.steps?.length, wait.split(" && ").length, `${tag}: a step for every cell it waits on`);
      for (const st of c.steps ?? []) assert.ok(st.lead.trim() && st.text?.trim(), `${tag}: a cell with no column name or no value`);
    }
    // Any other card that compares a cell with a value must be moved to fillRow, or say the value itself.
    for (const v of vals) if (!text.includes(v)) unnamed.push(`${tag}: waits for "${v}" and does not say so`);
    // The cursor follows the row: more than one cell waited on, so the cell pointed at depends on what is filled.
    const cells = new Set(wait.replace(/\s+/g, " ").match(/\b\w*(?:Cell|cell|cellOf|cit|Cit|s|c)\d*\((?:[^()]|\([^()]*\))*\)/g) ?? []);
    if (cells.size > 1 && c.pointAt && !/fillRow|firstOpen|\?|find\(/.test(c.pointAt.toString())) unnamed.push(`${tag}: waits on ${cells.size} cells and its cursor stays on the first`);
  });
}
// A card that says "choose the option that reads **X**" quotes an option the list really holds, word for word (owner,
// 1 Dec 2026: the six evidence steps paraphrased their G option).
{
  const opts = new Set<string>();
  const walk = (v: unknown): void => { if (typeof v === "string") opts.add(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(JSON.parse(readFileSync(new URL("../../lib/desk/li-sprints.json", import.meta.url), "utf8")));
  let quoted = 0;
  for (const [k, cards] of Object.entries(STEP_GUIDES)) for (const c of cards) for (const st of c.steps ?? []) {
    const m = st.text?.match(/option that reads \*\*(.+?)\*\*/);
    if (!m) continue;
    quoted++;
    assert.ok(opts.has(m[1]), `${k} "${c.title}": the card quotes an option the list does not hold: ${m[1]}`);
  }
  assert.ok(quoted >= 10, `only ${quoted} quoted options found`);
}
assert.deepEqual(unnamed, [], unnamed.join("\n"));
assert.ok(dictating > 60, `only ${dictating} cards with dictated values found: the pattern above has stopped matching`);
assert.ok(cellCards > 100, `only ${cellCards} cell cards found: the pattern above has stopped matching`);
console.log(`guide targets ok: ${Object.keys(STEP_GUIDES).length} guides, ${n} wait-for-a-value cards, ${cellCards} pointing at a cell`);
