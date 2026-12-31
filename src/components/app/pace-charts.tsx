"use client";

import { useState } from "react";
import { AsTable } from "@/components/desk/charts";
import { handIns, stepPace, type StepDay } from "@/lib/desk-pace";
import { calendarWeek, type PlanTask } from "@/lib/desk-plan";
import type { Desk } from "@/lib/desk/model";
import type { Progress } from "@/lib/desk/progress";
import { DIST_AVG, PASS } from "@/lib/desk/badges";

/**
 * The learner's own progress as charts (docs/CHARTS_AND_TABLES_PLAN.md phase 6). Every total on them is a number the page
 * already shows. Each says its result in a sentence and has its numbers as a table (AsTable), as the desk's charts do.
 */
const CARD = "rounded-xl border border-slate-200 bg-white p-4";
const H = "m-0 text-[18px] font-semibold tracking-[-0.01em] text-slate-900";
const NOTE = "m-0 text-[13px] leading-relaxed text-slate-600";
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** The yellow is too pale for a white page on its own: a thin edge, as on the dashboards (desk/charts.tsx fill). */
const edge = (c: string) => (c === "var(--dv-warn)" ? { boxShadow: "inset 0 0 0 1px var(--dv-todo-line)" } : {});
const Key = ({ swatch, children }: { swatch: string; children: React.ReactNode }) => (
  <li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: swatch, ...edge(swatch) }} />{children}</li>
);

/** Dashboard: the steps completed in each week, in front of the steps the plan puts there. */
export function StepsByWeek({ desk, p, start, days }: { desk: Desk; p: Progress; start: Date; days: StepDay[] }) {
  const [at, setAt] = useState<number | null>(null);
  const { weeks, undated, done } = stepPace(desk, p, start, days);
  if (done - undated === 0) return null; // nothing with a date yet: an empty chart says less than the page already does
  const now = calendarWeek(start);
  const max = Math.max(...weeks.map((w) => Math.max(w.planned, w.done)));
  const pct = (n: number) => `${(n / max) * 100}%`;
  const due = weeks.filter((w) => w.n <= now).reduce((n, w) => n + w.planned, 0);
  const gap = done - due;
  const words = (w: (typeof weeks)[number]) => `Week ${w.n}: ${plural(w.done, "step")} done, ${w.planned} planned`;
  return (
    <section aria-labelledby="dash-pace-h">
      <h2 id="dash-pace-h" className={`${H} mb-3`}>Steps done each week</h2>
      <div className={CARD}>
        <p className="m-0 text-[15px] text-slate-900">
          {now < 1 ? `You have done ${plural(done, "step")} before your start date.` : <>Your plan reaches {due} steps by the end of {now > weeks.length ? "the programme" : `week ${now}`}. You have done {done}{gap === 0 ? ", right on plan." : gap > 0 ? `, ${gap} ahead of plan.` : `, ${-gap} to go.`}</>}
        </p>
        <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[13px] text-slate-600"><Key swatch="var(--accent)">Done in that week</Key><Key swatch="var(--dv-none)">Planned</Key></ul>
        <div aria-hidden className="mt-7 grid h-[136px] grid-cols-12 items-end gap-1 border-b border-slate-300 sm:gap-2" onPointerLeave={() => setAt(null)}>
          {weeks.map((w) => (
            <div key={w.n} className="relative flex h-full items-end justify-center" onPointerEnter={() => setAt(w.n)}>
              <span className="absolute inset-x-0 bottom-0 rounded-t-[4px] bg-[var(--dv-none)]" style={{ height: pct(w.planned) }} />
              <span className="relative w-3/5 rounded-t-[4px] bg-[var(--accent)]" style={{ height: pct(w.done) }} />
              {w.done > 0 && <span className="absolute text-[12px] font-semibold tabular-nums text-slate-900" style={{ bottom: `calc(${pct(Math.max(w.done, w.planned))} + 2px)` }}>{w.done}</span>}
            </div>
          ))}
        </div>
        <div aria-hidden className="mt-1.5 grid grid-cols-12 gap-1 text-center text-[12px] tabular-nums text-slate-600 sm:gap-2">
          {weeks.map((w) => <span key={w.n} className={w.n === now ? "font-semibold text-indigo-700" : ""}>{w.n}</span>)}
        </div>
        <p aria-hidden className="m-0 mt-2 min-h-[19px] text-[13px] text-slate-600">{at ? words(weeks[at - 1]) : `Weeks from your start date${now >= 1 && now <= weeks.length ? `. This is week ${now}` : ""}.`}</p>
        {undated > 0 && <p className={`${NOTE} mt-1`}>{plural(undated, "step")} you finished before dates were kept {undated === 1 ? "is" : "are"} in your total but not in a bar.</p>}
        <AsTable cap="Steps done and planned in each week" cols={["Week", "Done", "Planned"]} rows={weeks.map((w) => [`Week ${w.n}`, w.done, w.planned])} />
      </div>
    </section>
  );
}

/** Reports: each submitted task's released score, against the two marks a badge uses. */
export function ScoreBars({ rows }: { rows: { id: string; title: string; score: number | null }[] }) {
  if (!rows.length) return null;
  const scored = rows.filter((r): r is { id: string; title: string; score: number } => r.score !== null);
  const low = scored.filter((r) => r.score < PASS).length;
  return (
    <section aria-labelledby="scores-h" className={CARD}>
      <h2 id="scores-h" className="m-0 text-[16px] font-semibold text-slate-900">Score by task</h2>
      <p className={`${NOTE} mt-1 max-w-[75ch]`}>
        {scored.length ? <>{scored.length - low} of {plural(scored.length, "scored task")} {scored.length - low === 1 ? "is" : "are"} at {PASS} or more, the mark a badge needs. </> : "No score is released yet. "}
        A badge is earned with distinction when its tasks average {DIST_AVG}.
      </p>
      <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[13px] text-slate-600">
        <Key swatch="var(--accent)">{PASS} or more</Key>{low > 0 && <Key swatch="var(--dv-warn)">Below {PASS}</Key>}
        <li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3.5 border-l-2 border-dashed border-[var(--dv-line)]" />{PASS}</li>
        <li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3.5 border-l-2 border-[var(--dv-line)]" />{DIST_AVG}</li>
      </ul>
      <ul className="m-0 mt-3 list-none columns-1 gap-x-8 p-0 lg:columns-2">
        {rows.map((r) => (
          <li key={r.id} title={r.title} className="flex break-inside-avoid items-center gap-3 py-[5px] text-[13px]">
            <span className="w-[44px] shrink-0 font-mono font-medium text-slate-700">{r.id}</span>
            {r.score === null ? <span className="flex-1 text-slate-600">Not scored: no answer-key items</span> : (
              <>
                <span aria-hidden className="relative h-3.5 min-w-0 flex-1 rounded-r-[4px] bg-slate-100">
                  <span className="absolute inset-y-0 left-0 rounded-r-[4px]" style={{ width: `${r.score}%`, background: r.score < PASS ? "var(--dv-warn)" : "var(--accent)", ...edge(r.score < PASS ? "var(--dv-warn)" : "") }} />
                  <span className="absolute -inset-y-[3px] border-l-2 border-dashed border-[var(--dv-line)]" style={{ left: `${PASS}%` }} />
                  <span className="absolute -inset-y-[3px] border-l-2 border-[var(--dv-line)]" style={{ left: `${DIST_AVG}%` }} />
                </span>
                <span className="w-7 shrink-0 text-right font-semibold tabular-nums text-slate-900">{r.score}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const STAND = {
  onTime: { name: "Handed in on time", cls: "bg-[#DCF5E5] text-[#166534]", v: "var(--dv-good)" },
  late: { name: "Handed in late", cls: "bg-[#FDECC0] text-[#92400E]", v: "var(--dv-warn)" },
  left: { name: "Still to hand in", cls: "border border-slate-300 bg-white text-slate-700", v: "var(--dv-none)" },
} as const;

/** Calendar: every task as a square under its week, by how it was handed in. */
export function HandInsByWeek({ desk, p, plan }: { desk: Desk; p: Progress; plan: PlanTask[] }) {
  const weeks = handIns(desk, p, plan);
  const sum = (k: keyof typeof STAND) => weeks.reduce((n, w) => n + w[k].length, 0);
  const kinds = Object.keys(STAND) as (keyof typeof STAND)[];
  return (
    <section aria-labelledby="handins-h" className={CARD}>
      <h2 id="handins-h" className="m-0 text-[16px] font-semibold text-slate-900">Hand-ins by week</h2>
      <p className={`${NOTE} mt-1`}>{sum("onTime")} on time, {sum("late")} late and {sum("left")} still to hand in.</p>
      <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[13px] text-slate-600">{kinds.map((k) => <Key key={k} swatch={STAND[k].v}>{STAND[k].name}</Key>)}</ul>
      <ol className="m-0 mt-3 grid list-none grid-cols-4 gap-2 p-0 sm:grid-cols-6 xl:grid-cols-12">
        {weeks.map((w) => (
          <li key={w.n} className="min-w-0">
            <p className="m-0 mb-1 text-[12.5px] text-slate-600">Week {w.n}</p>
            <ul className="m-0 grid list-none gap-1 p-0">
              {desk.order.flatMap((id) => kinds.filter((k) => w[k].includes(id)).map((k) => <li key={id} title={`${id} ${desk.tasks[id].title}`} className={`rounded-md px-1.5 py-[3px] text-center font-mono text-[12.5px] font-semibold ${STAND[k].cls}`}>{id}<span className="sr-only">, {STAND[k].name.toLowerCase()}</span></li>))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A small ring: how many of the tasks a badge needs are submitted. The words beside it say the same. */
export function Ring({ n, of }: { n: number; of: number }) {
  return (
    <svg viewBox="0 0 36 36" width="26" height="26" aria-hidden className="shrink-0">
      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--dv-none)" strokeWidth="5" />
      {n > 0 && <circle cx="18" cy="18" r="14" fill="none" stroke="var(--accent)" strokeWidth="5" strokeDasharray={`${(n / of) * 87.96} 87.96`} transform="rotate(-90 18 18)" />}
    </svg>
  );
}
