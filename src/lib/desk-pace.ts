import { addDays, type PlanTask } from "@/lib/desk-plan";
import { dayIndex, type Desk } from "@/lib/desk/model";
import { stepKey, type Progress } from "@/lib/desk/progress";

/**
 * The learner's pace against the plan (Dashboard and Calendar charts). Counts only: it changes no due date, lock or
 * score, and nothing here is a fault: a late hand-in costs nothing (desk-plan LATE_RULE).
 */
export interface StepDay { step: string; at: string }
export interface PaceWeek { n: number; planned: number; done: number }

/**
 * Steps completed in each week since the start date, beside the steps the plan puts in that week. A step finished before
 * the start counts in week 1 and one finished after the last week in the last bar, so the bars and `undated` together
 * always add up to the steps done.
 */
export function stepPace(desk: Desk, p: Progress, start: Date, days: StepDay[]): { weeks: PaceWeek[]; undated: number; done: number } {
  const at = new Map(days.map((d) => [d.step, d.at]));
  const last = desk.weeks.length;
  const weeks = desk.weeks.map((w) => ({ n: w.n, planned: 0, done: 0 }));
  let undated = 0, done = 0;
  for (const id of desk.order) {
    const t = desk.tasks[id];
    for (const s of t.steps) {
      weeks[t.week - 1].planned++;
      const k = stepKey(id, s.n);
      if (!p.done[k]) continue;
      done++;
      const iso = at.get(k);
      if (!iso) { undated++; continue; }
      const wk = Math.floor(dayIndex(start, new Date(iso)) / 7) + 1;
      weeks[Math.min(last, Math.max(1, wk)) - 1].done++;
    }
  }
  return { weeks, undated, done };
}

export interface HandIns { n: number; onTime: string[]; late: string[]; left: string[] }
/** Each week's tasks: handed in by its due day, handed in after it, or still to hand in. */
export const handIns = (desk: Desk, p: Progress, plan: PlanTask[]): HandIns[] =>
  desk.weeks.map((w) => {
    const ts = plan.filter((t) => t.week === w.n);
    const inBy = (t: PlanTask) => new Date(p.submitted[t.id]) < addDays(t.due, 1);
    return {
      n: w.n,
      onTime: ts.filter((t) => p.submitted[t.id] && inBy(t)).map((t) => t.id),
      late: ts.filter((t) => p.submitted[t.id] && !inBy(t)).map((t) => t.id),
      left: ts.filter((t) => !p.submitted[t.id]).map((t) => t.id),
    };
  });
