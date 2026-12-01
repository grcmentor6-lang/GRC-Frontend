// Where a guide card goes on a phone (guided-tour.tsx phonePlace): never over what it points at. Run: npx tsx <this file>
import assert from "node:assert/strict";
import { clearOfWindow, phonePlace, place, sidewaysBy, tipX } from "./guided-tour";

const VW = 390, VH = 844, FULL = 420, SHORT = 100;
const box = (top: number, height: number, left = 20, width = 350) => ({ top, left, width, height });
const covers = (p: { top: number }, h: number, t: { top: number; height: number }) => p.top < t.top + t.height && p.top + h > t.top;

// A target in the upper half: the whole card below it.
{
  const t = box(80, 120);
  const r = phonePlace([t], VW, VH, FULL, SHORT);
  assert.equal(r.fit, "full");
  assert.equal(r.pos.side, "bottom");
  assert.ok(!covers(r.pos, FULL, t));
}
// In the lower half: above it.
{
  const t = box(600, 120);
  const r = phonePlace([t], VW, VH, FULL, SHORT);
  assert.equal(r.fit, "full");
  assert.equal(r.pos.side, "top");
  assert.ok(!covers(r.pos, FULL, t));
}
// No room for the whole card on either side: the short form, still clear of it.
{
  const t = box(300, 300);
  const r = phonePlace([t], VW, VH, FULL, SHORT);
  assert.equal(r.fit, "compact");
  assert.ok(!covers(r.pos, SHORT, t));
}
// A tall target (a decision's options, a whole document): docked to the bottom edge.
{
  const r = phonePlace([box(60, 760)], VW, VH, FULL, SHORT);
  assert.equal(r.fit, "dock");
  assert.equal(r.pos.top, VH - SHORT - 14);
}
// A tall target with a cell pointed at inside it: beside the cell, never on it.
{
  const cell = box(200, 40);
  const r = phonePlace([box(60, 760), cell], VW, VH, FULL, SHORT);
  assert.equal(r.fit, "full");
  assert.ok(!covers(r.pos, FULL, cell));
}
// Never on a window raised over the card's layer.
{
  const t = box(80, 120);
  const raised = { top: 220, left: 0, width: 390, height: 500 };
  const r = phonePlace([t], VW, VH, FULL, SHORT, raised);
  assert.equal(r.fit, "dock");
}
console.log("guided-tour placement: ok");

// A register wider than its window (owner, 30 Nov 2026: the pointer and the hole drifted onto another cell when the
// table scrolled sideways). sidewaysBy: how far the pane scrolls to show a cell in its room, right of a sticky column.
{
  assert.equal(sidewaysBy(100, 700, 200, 300), 0, "a cell already in view is not scrolled to");
  assert.equal(sidewaysBy(100, 700, 900, 1000), 550, "a cell off to the right comes to the middle of the room");
  assert.equal(sidewaysBy(250, 700, 120, 220), -305, "a cell under the sticky row-name column comes out from under it");
  assert.equal(sidewaysBy(100, 700, 900, 1700), 800, "a cell wider than the room shows its start");
  // tipX: the cursor's tip on the part of the cell that shows, never on its hidden part or under the sticky column.
  assert.equal(tipX(300, 400, -Infinity), 350);
  assert.equal(tipX(300, 400, 360), 380, "half under the sticky column: the tip on the half that shows");
  assert.equal(tipX(300, 400, 398), null, "all but a sliver hidden: no tip rather than one on the next cell");
}
// The card keeps off a control floating over the guide's layer ("Ask your mentor", bottom right): a card under it lost
// its Got it (sweep, 30 Nov 2026, F1.1 step 3 and F1.2 step 7).
{
  const g = globalThis as unknown as { window: { innerWidth: number; innerHeight: number } };
  g.window = { innerWidth: 1366, innerHeight: 768 };
  const ask = { top: 690, left: 1180, width: 170, height: 48 };
  const target = { top: 600, left: 1000, width: 340, height: 60 };
  const p = place(target, 220, 1, { raised: null, also: null, focus: null, over: [ask] });
  const card = { top: p.top, left: p.left, width: 360, height: 220 };
  const hits = !(card.left + card.width <= ask.left || card.left >= ask.left + ask.width || card.top + card.height <= ask.top || card.top >= ask.top + ask.height);
  assert.ok(!hits, `card ${JSON.stringify(card)} sits under Ask your mentor`);
  // On a phone the docked card sits above it.
  const d = phonePlace([{ top: 60, left: 20, width: 350, height: 760 }], 390, 844, 420, 100, null, [{ top: 776, left: 220, width: 150, height: 48 }]);
  assert.equal(d.fit, "dock");
  assert.ok(d.pos.top + 100 <= 776, "docked card clear of the launcher");
}
// The lit box never runs under the step's second window (T8.2 step 3, "One row, worked": SITL-ADD-16 over the row's start).
{
  const row = { top: 462, left: 200, width: 1040, height: 86 };
  const win = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });
  assert.deepEqual(clearOfWindow(row, win(14, 205, 476, 635)), { top: 462, left: 496, width: 744, height: 86 }, "window over the row's start");
  assert.deepEqual(clearOfWindow(row, win(900, 205, 476, 635)), { top: 462, left: 200, width: 694, height: 86 }, "window over the row's end");
  assert.equal(clearOfWindow(row, win(1300, 205, 300, 635)), row, "window beside the row");
  assert.equal(clearOfWindow(row, win(500, 300, 200, 500)), row, "window in the middle: left as it is");
  assert.equal(clearOfWindow(row, null), row);
}
console.log("guided-tour sideways and launcher: ok");
