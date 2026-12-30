"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { stepKey } from "@/lib/desk/progress";
import { dashById, type Part } from "@/lib/desk/dash";
import { effectOf, stepEffect, type Change, type StepEffect } from "@/lib/desk/dash-effects";
import { fill } from "./charts";
import { useDesk } from "./desk-context";
import { press } from "./ui";

/** Folded or not, kept for the visit and the next one: a learner who wants the room for the table keeps it. */
const FOLD = "grc101.change.folded";
const folded0 = () => { try { return localStorage.getItem(FOLD) === "1"; } catch { return false; } };

/** Before and after to one scale: both bars are the whole set, so the eye compares like with like. Its numbers are also in the words beside it. */
function Bar({ name, parts, total, sub }: { name: string; parts: Part[]; total: number; sub?: string }) {
  return (
    <div className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-2.5">
      <span className="text-[13px] font-semibold leading-none text-[#111827]">{name}{sub && <span className="sr-only">, {sub}</span>}</span>
      <div aria-hidden className="flex h-[22px] gap-[2px]">
        {parts.map((p, i) => (
          <span key={p.name} title={`${p.name}: ${p.rows.length} of ${total}`} className={`grid min-w-[20px] place-items-center text-[12px] font-semibold tabular-nums leading-none ${i === 0 ? "rounded-l-[4px]" : ""} ${i === parts.length - 1 ? "rounded-r-[4px]" : ""}`} style={{ ...fill(p.tone), flex: `${p.rows.length} 1 0` }}>{p.rows.length}</span>
        ))}
      </div>
    </div>
  );
}

const moved = (c: Change) => c.before !== c.after;
/** "Implemented 1 to 4, up 3": the change in words, so nothing rests on colour or on comparing two bars. */
function ChangeWords({ changes, after }: { changes: Change[]; after: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-snug text-[#3F4757]">
      {changes.map((c) => (
        <li key={c.name} className="flex items-start gap-1.5">
          <span aria-hidden className="mt-[4px] h-2.5 w-2.5 shrink-0 rounded-[3px]" style={fill(c.tone)} />
          <span>
            {c.name}{" "}
            {moved(c) && after
              ? <strong className="font-semibold tabular-nums text-[#111827]">{c.before} to {c.after}, {c.after > c.before ? "up" : "down"} {Math.abs(c.after - c.before)}</strong>
              : <span className="tabular-nums">{after ? c.after : c.before}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Compare({ e, done, both }: { e: StepEffect; done: boolean; both: boolean }) {
  const started = e.changes.some(moved);
  if (e.total === 1)
    // One thing, not a set: a bar of one would say nothing.
    return (
      <p className="text-[14px] leading-snug text-[#3F4757]">
        {both && <><strong className="font-semibold text-[#111827]">Before:</strong> {e.before[0]?.name}. </>}
        <strong className="font-semibold text-[#111827]">After:</strong> {started || done ? `${e.after[0]?.name}.` : "shows here once your answer is in."}
      </p>
    );
  return (
    <div className="grid gap-1.5">
      {both && <Bar name="Before" parts={e.before} total={e.total} />}
      <Bar name="After" parts={e.after} total={e.total} sub={started ? undefined : "nothing changed yet"} />
      <div className="mt-0.5 @xl:pl-[62px]"><ChangeWords changes={e.changes} after={started} /></div>
    </div>
  );
}

/**
 * What the step in hand changes on a dashboard (owner, 30 Dec 2026; research in docs/dash-effects/research.md). While
 * the step is open, before and after stand together on one scale; once it is done, the after alone, its change still
 * written out, with the before one click away. `where`: the band across the step's window, the card in the step's row,
 * or the top of the dashboard itself, which has its own heading.
 */
export function StepChange({ task, n, where }: { task: string; n: number; where: "band" | "row" | "dash" }) {
  const { desk, progress, openTool } = useDesk();
  const [folded, setFolded] = useState(() => where === "band" && folded0());
  const [was, setWas] = useState(false);
  if (!effectOf(task, n)) return null;
  const e = stepEffect(desk, progress, task, n)!;
  const def = dashById(e.gauge.dash)!, done = !!progress.done[stepKey(task, n)];
  const started = e.changes.some(moved), fold = (x: boolean) => { setFolded(x); try { localStorage.setItem(FOLD, x ? "1" : "0"); } catch {} };
  const state = done ? "Your work on this step is counted." : started ? "Counted from what you have entered so far. Not checked yet." : "After moves as you fill in the step.";
  const button = `rounded-[8px] px-2.5 py-1.5 text-[13px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] pointer-coarse:min-h-11 ${press}`;
  const head = (
    <div className="flex min-w-0 items-start gap-2.5">
      <span aria-hidden className={`${where === "band" ? "hidden md:grid" : "grid"} h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#EEF0FF] text-[#4338CA]`}><Icon name={def.icon} size={17} /></span>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold leading-tight text-[#111827]">{where === "dash" ? `What step ${n} changes` : def.name}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-[#3F4757]">{e.gauge.title}</p>
      </div>
    </div>
  );
  if (folded)
    return (
      <section aria-label={`${def.name}, before and after`} data-guide="step-change" className="flex shrink-0 items-center gap-2.5 border-b border-[#DDE1E8] bg-white px-4 py-1.5">
        <Icon name={def.icon} size={16} className="shrink-0 text-[#4338CA]" />
        <p className="min-w-0 flex-1 truncate text-[13px] text-[#3F4757]"><strong className="font-semibold text-[#111827]">{def.name}</strong> {e.changes.filter(moved).map((c) => `${c.name} ${c.before} to ${c.after}`).join(", ") || e.gauge.title}</p>
        <button type="button" onClick={() => fold(false)} data-change-show aria-expanded={false} className={button}>Show change</button>
      </section>
    );
  return (
    <section
      aria-label={`${def.name}, ${done && !was ? "after" : "before and after"}`}
      data-guide="step-change"
      data-state={done ? "done" : started ? "started" : "open"}
      className={`@container shrink-0 bg-white ${where === "band" ? "border-b border-[#DDE1E8] px-4 py-3" : "rounded-[14px] border border-[#DDE1E8] p-4"} ${where === "row" ? "mb-3" : ""}`}
    >
      <div className={`grid gap-x-6 gap-y-2.5 ${where === "band" ? "max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-2 max-md:gap-y-1.5" : ""} @3xl:grid-cols-[250px_minmax(0,1fr)_auto] @3xl:items-start`}>
        {head}
        <div className={`min-w-0 ${where === "band" ? "max-md:order-3 max-md:col-span-2" : ""}`}>
          <Compare e={e} done={done} both={!done || was} />
          {/* On a phone the sentence stays in the step's row: here it left no room for the table. */}
          <p className={`mt-1.5 ${where === "band" ? "max-md:hidden" : ""} text-[13px] leading-snug text-[#3F4757] ${e.total > 1 ? "@xl:pl-[62px]" : ""}`}>{e.why} <span className="text-[#5B6474]">{state}</span></p>
        </div>
        {(where !== "dash" || done) && <div className={`flex flex-wrap gap-1 ${where === "band" ? "max-md:order-2 max-md:max-w-[200px] max-md:justify-end" : ""} @3xl:-mr-1.5 @3xl:flex-col @3xl:items-end`}>
          {where !== "dash" && <button type="button" onClick={() => openTool(`dash|${def.id}`)} className={`${button} border border-[#C7CBF5] bg-[#F7F8FF]`}>Open dashboard</button>}
          {done && <button type="button" onClick={() => setWas(!was)} aria-pressed={was} className={button}>{was ? "Hide before" : "Show before"}</button>}
          {where === "band" && <button type="button" onClick={() => fold(true)} aria-expanded className={button}>Hide</button>}
        </div>}
      </div>
    </section>
  );
}
