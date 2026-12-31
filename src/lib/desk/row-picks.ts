import type { Desk } from "./model";
import { toLearner } from "./names";
import type { Progress } from "./progress";
import { addedBy, cellValue, derivedAt, regRows, withCols, type Register, type RowCheckSpec } from "./registers";

/**
 * What "Check my answers" sends for a per-row decision (POST /me/desk/rows): one pick per row the step decides, labelled
 * as the key holds it, and the label each row shows (`shown`, which differs from the sent one where the key is looked up
 * by another column, `ask`). Lists, never objects keyed by label: the API client case-converts object keys. Shared by the
 * desk (components/desk/work-kinds.tsx RowCheck) and the round-trip test (check-roundtrip.test.ts), so what is tested is
 * what is sent.
 */
export function rowPicks(reg: Register, chk: RowCheckSpec, desk: Desk, p: Progress, taskId: string, n: number): { picks: { label: string; pick: string }[]; shown: string[] } {
  // The rows this step decides: a step that works on some rows only (`only`, or the rows it added) checks those. The label
  // is read as filled, since a register built row by row has no given cells. A value the platform wrote itself (derived)
  // is not the learner's answer, so it is not checked.
  const own = (r: string[], ri: number) => reg.mine(r, desk) && (!reg.only?.[n] || reg.only[n](r, p)) && (reg.grow?.adds[n] === undefined || addedBy(reg, p, taskId, ri) === n);
  const picks: { label: string; pick: string }[] = [];
  const shown: string[] = [];
  regRows(reg, p, taskId).forEach((r, ri) => {
    if (!own(r, ri) || derivedAt(reg, p, taskId, ri, chk.col) !== null) return;
    picks.push({ label: cellValue(reg, p, taskId, ri, chk.ask ?? chk.label), pick: [chk.col, ...withCols(chk)].map((ci) => cellValue(reg, p, taskId, ri, ci)).join(" · ") });
    shown.push(cellValue(reg, p, taskId, ri, chk.label));
  });
  return { picks, shown };
}

/** How often a table may be checked wrong before its answers show (backend api/desk.py ROW_TRIES; owner, 31 Dec 2026). */
export const ROW_TRIES = 3;

/** A table's wrong tries, in the learner's names: the count, and by row its first pick, its last and whether that is right.
 *  Undefined: never checked wrong. */
export function triesAt(p: Progress, id: string): { n: number; left: number; rows: Record<string, { first: string; last: string; right: boolean }> } | undefined {
  const t = p.rowTries?.[id];
  if (!t?.n) return undefined;
  return { n: t.n, left: Math.max(0, ROW_TRIES - t.n), rows: Object.fromEntries(t.rows.map(([l, first, last, right]) => [toLearner(l), { first: toLearner(first), last: toLearner(last), right }])) };
}
