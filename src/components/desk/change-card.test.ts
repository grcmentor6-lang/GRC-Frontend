// The card on what a step changes comes after the step's dashboard questions: until those are answered, the button it
// points at opens the dashboard they are about.   npx tsx src/components/desk/change-card.test.ts
import assert from "node:assert/strict";
import { DASH_READS } from "../../lib/desk/dash";
import { EFFECTS } from "../../lib/desk/dash-effects";
import { guideFor } from "./step-guides";

let cards = 0;
for (const key of Object.keys(EFFECTS)) {
  const titles = (guideFor(key, { t: "x", o: "y" }) ?? []).map((c) => c.title);
  const at = titles.findIndex((t) => t.startsWith("This step changes the "));
  if (at < 0) continue;
  cards++;
  assert.ok(at > 0, `${key}: the change card is first`);
  if (DASH_READS[key]) assert.ok(at > titles.findIndex((t) => t.startsWith("Back to step")), `${key}: the change card comes before the questions`);
}
assert.ok(cards >= 12, `only ${cards} dashboards introduced`);
console.log(`change card: ok (${cards} steps)`);
