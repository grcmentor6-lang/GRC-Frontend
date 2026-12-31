import { rmfKey, rmfMiss } from "./forms";
import type { LabState } from "./labs";
import { rmfTable, type Step, type Task } from "./model";
import { stepKey, type Progress } from "./progress";
import { briefKey, briefOf } from "./registers";
import { triesAt } from "./row-picks";

/**
 * Where a mentee went wrong, in a few words, for the red flags of the mentor portal (owner, 31 Dec 2026): a mentor finds
 * what to explain without opening every step. A mistake put right later still counts: it was one. Null: nothing wrong.
 */
const rows = (n: number) => `${n} ${n === 1 ? "row" : "rows"} wrong`;
const kept = (p: Progress, key: string, cell: string) => (p.grids?.[key]?.[cell] ?? "").split(",").filter(Boolean).length;

/** Each row's first pick, right or wrong: what the score counts. Empty until the table is checked. */
export function firstTry(p: Progress, id: string): boolean[] {
  const t = triesAt(p, id);
  if (t) return Object.values(t.rows).map((r) => r.right && r.first === r.last);
  return Object.values(p.rowChecks?.[id]?.rows ?? {}).flatMap((r) => (typeof r.correct === "boolean" ? [r.correct] : []));
}

export function stepWrong(p: Progress, task: Task, s: Step): string | null {
  const said: string[] = [];
  if (s.did && p.decisions?.[s.did]?.correct === false) said.push("wrong answer");
  let n = firstTry(p, stepKey(task.id, s.n)).filter((x) => !x).length;
  // The tables and drafts checked in the browser keep which rows were wrong at the check (work-kinds.tsx RmfCheck, BriefCheck).
  const t = rmfTable(s);
  if (t !== null) n += kept(p, rmfKey(task.id), rmfMiss(t));
  const b = briefOf(task.id, s.n);
  if (b?.steps[s.n] !== undefined) n += kept(p, briefKey(task.id, b.code), `${b.steps[s.n]},miss`);
  if (n) said.push(rows(n));
  const text = said.join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) : null;
}

export const messageWrong = (p: Progress, id: string): string | null => (p.decisions?.[id]?.correct === false ? "Wrong reply" : null);

export function labWrong(s?: LabState): string | null {
  const parts = Object.values(s?.parts ?? {});
  const checks = parts.reduce((n, r) => n + (r.misses ?? 0), 0);
  const bad = parts.reduce((n, r) => n + Object.values(r.rows ?? {}).filter((x) => x.correct === false).length, 0);
  return [checks ? `${checks} wrong ${checks === 1 ? "try" : "tries"}` : "", bad ? rows(bad) : ""].filter(Boolean).join(", ") || null;
}
