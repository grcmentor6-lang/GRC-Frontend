/**
 * Guide cards that could never move on, or pointed at nothing, for every learner (guide sweep, 30 Nov 2026). The browser
 * sweep that found them walks every card; these are its findings pinned where no browser is needed.
 * Run: npx tsx src/components/desk/guide-targets.test.ts
 */
import assert from "node:assert/strict";
import { guideFor, STEP_GUIDES } from "./step-guides";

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
console.log(`guide targets ok: ${Object.keys(STEP_GUIDES).length} guides, ${n} wait-for-a-value cards`);
