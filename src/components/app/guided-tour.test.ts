// Where a guide card goes on a phone (guided-tour.tsx phonePlace): never over what it points at. Run: npx tsx <this file>
import assert from "node:assert/strict";
import { between, clearOfWindow, colSnap, phonePlace, place, sidewaysBy, tipX } from "./guided-tour";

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
// The card keeps off what is read with the cell it has the learner fill (owner, 1 Dec 2026: T7.2 step 7, the card sat
// above the lit row, on the grey worked row and the F and G column headings). With room beside the row it goes there.
{
  const g = globalThis as unknown as { window: { innerWidth: number; innerHeight: number } };
  g.window = { innerWidth: 1366, innerHeight: 768 };
  const row = { top: 330, left: 180, width: 704, height: 350 };
  const cell = { top: 336, left: 620, width: 170, height: 30 };
  const heads = { top: 110, left: 180, width: 704, height: 80 };
  const worked = { top: 192, left: 180, width: 704, height: 130 };
  const p = place(row, 175, 1, { raised: null, also: null, focus: cell, soft: [row, heads, worked] });
  const card = { top: p.top, left: p.left, width: 360, height: 175 };
  const hits = (b: { top: number; left: number; width: number; height: number }) => !(card.left + card.width <= b.left || card.left >= b.left + b.width || card.top + card.height <= b.top || card.top >= b.top + b.height);
  assert.ok(!hits(row) && !hits(heads) && !hits(worked), `card ${JSON.stringify(card)} covers the row, its headings or the worked row`);
  // Nowhere clear (a tall card on a short screen, the row across the whole width): the cell is never covered, and the
  // place taken is the one that covers least, not the first with an arrow.
  g.window = { innerWidth: 1280, innerHeight: 620 };
  const wide = { top: 250, left: 0, width: 1280, height: 120 };
  const c2 = { top: 260, left: 500, width: 200, height: 30 };
  const q = place(wide, 420, 1, { raised: null, also: null, focus: c2, soft: [wide] });
  const k2 = { top: q.top, left: q.left, width: 360, height: 420 };
  assert.ok(k2.left + 360 <= c2.left || k2.left >= c2.left + c2.width || k2.top + 420 <= c2.top || k2.top >= c2.top + c2.height, "card on the cell pointed at");
  const area = (k: { top: number; left: number }) => Math.max(0, Math.min(k.top + 420, wide.top + wide.height) - Math.max(k.top, wide.top)) * 360;
  assert.ok(area(k2) <= area({ top: 14, left: 14 }), "a place that covers more of the row than a corner would");
  // The "lock?" strip the card says to click is never under the card.
  g.window = { innerWidth: 1366, innerHeight: 768 };
  const strip = { top: 520, left: 300, width: 500, height: 44 };
  const t = place({ top: 300, left: 300, width: 500, height: 270 }, 200, 1, { raised: null, also: null, focus: null, over: [strip] });
  assert.ok(t.top + 200 <= strip.top || t.top >= strip.top + strip.height || t.left + 360 <= strip.left || t.left >= strip.left + strip.width, "card on the lock strip");
  // A target inside a floating window: the card goes beside the window, not on the entries under the target.
  g.window = { innerWidth: 1280, innerHeight: 620 };
  const win = { top: 55, left: 64, width: 547, height: 425 };
  const clause = { top: 159, left: 78, width: 519, height: 241 };
  const h = place(clause, 176, 1, { raised: null, also: null, focus: null, soft: [win], holder: win });
  assert.ok(h.left >= win.left + win.width, "card on the window the target is in");
  assert.equal(h.side, "right");
}
// A sideways scroll ends on a column's edge: the first column starting in the room is brought to its start.
{
  assert.equal(colSnap(200, [120, 260, 480, 700], 480), 60, "the column cut by the sticky row name goes; the next starts at the room's edge");
  assert.equal(colSnap(200, [200, 420], 420), 0, "already on an edge");
  assert.equal(colSnap(200, [120, 700], 480), 0, "no edge between the room's start and the cell: left as it is");
}
console.log("guided-tour reading room and column snap: ok");

// The mentor button over the toolbar's Learn: the card sits above that button, never docked onto Learn (F1.2 step 5, phone).
{
  const learn = { top: 775, left: 163, width: 64, height: 62 }, mentor = { top: 655, left: 311, width: 150, height: 42 };
  const r = phonePlace([learn], VW, VH, 260, SHORT, null, [mentor]);
  assert.ok(!covers(r.pos, r.fit === "full" ? 260 : SHORT, learn), "card on the button it asks for");
  assert.equal(r.pos.top, 655 - 12 - 260, "whole, above the mentor button");
}
// The light on its way: exactly on its target at the end, whatever it was doing, and from the middle of it when there was none.
{
  const a = { top: 0, left: 0, width: 100, height: 40 }, b = { top: 200, left: 300, width: 50, height: 20 };
  assert.deepEqual(between(a, b, 0), a);
  assert.deepEqual(between(a, b, 1), b);
  assert.deepEqual(between(a, b, 0.5), { top: 100, left: 150, width: 75, height: 30 });
  assert.equal(between(a, null, 1), null, "no target at the end: no light");
  const born = between(null, b, 0)!;
  assert.ok(born.left >= b.left && born.left + born.width <= b.left + b.width, "opens inside its target");
}
console.log("guided-tour light and phone card over a floating button: ok");
