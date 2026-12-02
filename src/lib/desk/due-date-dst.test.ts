/**
 * Due dates across a clock change (answer-source check, 2 Dec 2026): a start on Thu 29 Oct 2026 in New York put every
 * due date after 1 Nov one day early, so My plan and F1.1 step 5's expected values disagreed with Home › Calendar.
 * Run: npx tsx src/lib/desk/due-date-dst.test.ts
 */
process.env.TZ = "America/New_York";
import assert from "node:assert/strict";

void (async () => {
  const { dayIndex, dueDate, startOf, weekOpen } = await import("./model");
  const start = startOf("2026-10-29");
  const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  assert.equal(day(dueDate(start, 3)), "2026-11-01");
  assert.equal(day(dueDate(start, 7)), "2026-11-05");
  assert.equal(dueDate(start, 7).getHours(), 0);
  assert.equal(day(dueDate(start, 77)), "2027-01-14");
  assert.equal(dayIndex(start, new Date(2026, 10, 5, 0, 30)), 7);
  assert.equal(weekOpen(2, start, new Date(2026, 10, 5, 0, 30)), true);
  assert.equal(weekOpen(2, start, new Date(2026, 10, 4, 23, 30)), false);
  // Spring forward: a March start.
  const s2 = startOf("2027-03-11");
  assert.equal(day(dueDate(s2, 7)), "2027-03-18");
  assert.equal(dayIndex(s2, new Date(2027, 2, 18, 0, 30)), 7);
  console.log("due dates across a clock change: ok");
})();
