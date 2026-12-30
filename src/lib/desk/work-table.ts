import { rmfTable, workKind, isFillCell, type Desk, type Step, type Task } from "./model";
import { addedBy, briefKey, briefOf, cellValue, regOf, regRows } from "./registers";
import { gridKey } from "./work";
import type { Progress } from "./progress";

export type WorkTable = { h: string[]; r: string[][] };

/**
 * What a learner wrote in a step's table or brief, cell by cell, for their mentor. My Submissions gives such a step one
 * line ("REG-RISK column C: 12 of 14 cells filled"), which is enough for the person who wrote it and tells a reader
 * nothing. Null for a step that is not a table: submissionText already says all of it. The cells are the learner's own,
 * right or wrong; no key is read.
 */
export function stepTable(desk: Desk, p: Progress, task: Task, s: Step): WorkTable | null {
  const table = (h: string[], r: string[][]) => (r.length ? { h, r } : null);
  const reg = regOf(task.id, s.n);
  if (reg?.steps[s.n]) {
    const all = reg.cols.map((_, i) => i);
    const own = reg.steps[s.n].length ? reg.steps[s.n] : reg.split?.[s.n] ? [reg.split[s.n].col] : all;
    // The row's own name goes first: the column its check goes by, else the first, and the next one where that is only a number.
    const label = reg.checkRows?.[s.n]?.label ?? 0;
    const cols = [...new Set([label, ...(reg.cols[label].auto ? [Math.min(label + 1, all.length - 1)] : []), ...own])].sort((a, b) => a - b);
    const mine = own.filter((ci) => !reg.cols[ci].auto && ci !== label);
    const adds = reg.grow?.adds[s.n];
    const rows = regRows(reg, p, task.id).flatMap((given, ri) => {
      if (adds === undefined ? !reg.mine(given, desk) || (reg.only?.[s.n] && !reg.only[s.n](given, p)) : addedBy(reg, p, task.id, ri) !== s.n) return [];
      return (mine.length ? mine : own).some((ci) => cellValue(reg, p, task.id, ri, ci).trim()) ? [cols.map((ci) => cellValue(reg, p, task.id, ri, ci))] : [];
    });
    return table(cols.map((ci) => reg.cols[ci].h), rows);
  }
  const b = briefOf(task.id, s.n);
  const at = b?.steps[s.n];
  if (b && at !== undefined) {
    const v = p.grids?.[briefKey(task.id, b.code)] ?? {};
    const S = b.sections[at];
    const lines = S.lines ? S.lines.map((l, i) => [l.l, v[`${at},${i}`] ?? ""]) : (v[`${at},0`] ?? "").split("\n").map((x, i) => [`${i + 1}`, x]);
    return table([S.h, "Written"], [...lines, ["Source", v[`${at},src`] ?? ""]].filter(([, x]) => x.trim()));
  }
  if (rmfTable(s) !== null) return null; // submissionText writes these out in full
  if (s.kind === "do" && workKind(s, desk) === "grid") {
    const pl = desk.tp[s.key]?.pl as { h?: string[]; r?: unknown[][] } | undefined;
    const v = p.grids?.[gridKey(task.id, s.key)] ?? {};
    const rows = (pl?.r ?? []).flatMap((r, ri) =>
      r.some((c, ci) => isFillCell(c) && (v[`${ri},${ci}`] ?? "").trim()) ? [r.map((c, ci) => (isFillCell(c) ? (v[`${ri},${ci}`] ?? "") : String(c ?? "")))] : []);
    return table(pl?.h ?? [], rows);
  }
  return null;
}
