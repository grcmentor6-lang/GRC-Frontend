"use client";

import { useEffect, useMemo, useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { stepKey } from "@/lib/desk/progress";
import { dashById, type Part } from "@/lib/desk/dash";
import { effectOf, stepEffect, taskEffects, type Change, type StepEffect } from "@/lib/desk/dash-effects";
import { fill } from "./charts";
import { useDesk } from "./desk-context";
import { press } from "./ui";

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

/** Before alone until the work is complete, then both (owner, 31 Dec 2026). `wait`: where the after will show, while there is none. */
function Compare({ e, wait }: { e: StepEffect; wait?: string }) {
  if (e.total === 1)
    // One thing, not a set: a bar of one would say nothing.
    return (
      <p className="text-[14px] leading-snug text-[#3F4757]">
        <strong className="font-semibold text-[#111827]">Before:</strong> {e.before[0]?.name}.{" "}
        <strong className="font-semibold text-[#111827]">After:</strong> {wait ?? `${e.after[0]?.name}.`}
      </p>
    );
  return (
    <div className="grid gap-1.5">
      <Bar name="Before" parts={e.before} total={e.total} />
      {wait ? <p className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-2.5 text-[13px] leading-snug text-[#5B6474]"><span className="font-semibold leading-none text-[#111827]">After</span><span className="flex min-h-[22px] items-center rounded-[4px] border border-dashed border-[#9CA3AF] px-2 py-0.5">{wait}</span></p> : <Bar name="After" parts={e.after} total={e.total} sub={e.changes.some(moved) ? undefined : "nothing changed"} />}
      <div className="mt-0.5 @xl:pl-[62px]"><ChangeWords changes={wait ? e.changes.filter((c) => c.before) : e.changes} after={!wait} /></div>
    </div>
  );
}

/** Before, after, and why it matters to the office: the same in the step's row, on the dashboard and once the step is done. */
function BeforeAfter({ e, wait, note }: { e: StepEffect; wait?: string; note?: string }) {
  return (
    <div className="min-w-0">
      <Compare e={e} wait={wait} />
      <p className={`mt-1.5 text-[13px] leading-snug text-[#3F4757] ${e.total > 1 ? "@xl:pl-[62px]" : ""}`}>{e.why}{note && <span className="text-[#5B6474]"> {note}</span>}</p>
    </div>
  );
}

const button = `rounded-[10px] px-3 py-2 text-[13.5px] font-semibold pointer-coarse:min-h-11 ${press}`;

/**
 * What the step in hand changes on a dashboard (owner, 30 and 31 Dec 2026; research in docs/dash-effects/research.md): the
 * office before it, then before and after together on one scale once the step is complete, in the step's row and at the top of the dashboard itself, which has its own heading. The
 * step's window only carries a button to the dashboard (StepDashButton): a band there took the table's room.
 */
export function StepChange({ task, n, where }: { task: string; n: number; where: "row" | "dash" }) {
  const { desk, progress, openTool, frozen } = useDesk();
  if (!effectOf(task, n)) return null;
  const e = stepEffect(desk, progress, task, n)!;
  const def = dashById(e.gauge.dash)!, done = !!progress.done[stepKey(task, n)];
  return (
    <section
      aria-label={`${def.name}, before and after`}
      data-guide="step-change"
      data-state={done ? "done" : "open"}
      className={`@container shrink-0 rounded-[14px] border border-[#DDE1E8] bg-white p-4 ${where === "row" ? "mb-3" : ""}`}
    >
      <div className="grid gap-x-6 gap-y-2.5 @3xl:grid-cols-[250px_minmax(0,1fr)_auto] @3xl:items-start">
        <div className="flex min-w-0 items-start gap-2.5">
          <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#EEF0FF] text-[#4338CA]"><Icon name={def.icon} size={17} /></span>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold leading-tight text-[#111827]">{where === "dash" ? `What step ${n} ${done ? "changed" : "changes"}` : def.name}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-[#3F4757]">{e.gauge.title}</p>
          </div>
        </div>
        <BeforeAfter e={e} wait={done ? undefined : `Shows here once ${frozen ? "they" : "you"} complete the step.`} note={done && frozen ? "Any wrong answer is already corrected here." : undefined} />
        {where === "row" && <button type="button" onClick={() => openTool(`dash|${def.id}`)} className={`${button} justify-self-start border border-[#C7CBF5] bg-[#F7F8FF] text-[#4338CA] hover:bg-[#EEF0FF]`}>Open dashboard</button>}
      </div>
    </section>
  );
}

/**
 * The office before a task, on each dashboard the task changes, from the moment the learner comes to it; before and after
 * once the task is handed in (owner, 31 Dec 2026: "In the tasks also"). Nothing on a task that changes none.
 */
export function TaskChange({ task }: { task: string }) {
  const { desk, progress, openTool, frozen } = useDesk();
  const es = useMemo(() => taskEffects(desk, progress, task), [desk, progress, task]);
  if (!es.length) return null;
  const done = !!progress.submitted[task], who = frozen ? "they submit" : "you submit";
  return (
    <section aria-labelledby={`${task}-change`} data-guide="task-change" data-state={done ? "done" : "open"} className="@container border-b border-[#DDE1E8] px-4 py-3.5">
      <h2 id={`${task}-change`} className="text-[15px] font-semibold text-[#111827]">{done ? "What this task changed" : "The office before this task"}</h2>
      <p className="mt-0.5 text-[13px] leading-snug text-[#3F4757]">{done ? `The office before the task, and after ${frozen ? "their" : "your"} work.` : `After shows here once ${who} the task.`}</p>
      <ul className="mt-2 divide-y divide-[#E9ECF1]">
        {es.map((e) => {
          const def = dashById(e.gauge.dash)!;
          return (
            <li key={def.id} className="grid gap-x-6 gap-y-2 py-2.5 last:pb-0 @3xl:grid-cols-[250px_minmax(0,1fr)] @3xl:items-start">
              <button type="button" onClick={() => openTool(`dash|${def.id}`)} title={`Open ${def.name}`} className={`focus-ring flex min-w-0 items-start gap-2.5 rounded-[10px] text-left ${press}`}>
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#EEF0FF] text-[#4338CA]"><Icon name={def.icon} size={17} /></span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold leading-tight text-[#4338CA] underline-offset-2 hover:underline">{def.name}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#3F4757]">{e.gauge.title}</span>
                </span>
              </button>
              <div className="min-w-0">{done ? <Compare e={e} /> : <BeforeOnly e={e} />}</div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
const BeforeOnly = ({ e }: { e: StepEffect }) =>
  e.total === 1 ? <p className="text-[14px] leading-snug text-[#3F4757]"><strong className="font-semibold text-[#111827]">Before:</strong> {e.before[0]?.name}.</p> : (
    <div className="grid gap-1.5">
      <Bar name="Before" parts={e.before} total={e.total} />
      <div className="@xl:pl-[62px]"><ChangeWords changes={e.changes.filter((c) => c.before)} after={false} /></div>
    </div>
  );

/**
 * Shown by itself the moment a step that changes a dashboard is marked complete (owner, 30 Dec 2026): what it was, what it
 * is now. The browser's own dialog, so focus, Escape and everything behind it are held; the next step's guide waits for it
 * (guided-tour.tsx useTourOnce). Nothing where the step moved no number.
 */
export function StepResult({ step, onClose }: { /** "T4.1-5" */ step: string; onClose: () => void }) {
  const { desk, progress, openTool } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  const [task, n] = [step.slice(0, step.lastIndexOf("-")), Number(step.slice(step.lastIndexOf("-") + 1))];
  const e = stepEffect(desk, progress, task, n), shows = !!e?.changes.some(moved);
  useEffect(() => {
    if (!shows) return onClose();
    const box = ref.current;
    box?.showModal();
    // Its own Escape only: the windows under it listen on the page. Natively, since React's own listener is on the page too.
    const keep = (ev: KeyboardEvent) => ev.key === "Escape" && ev.stopPropagation();
    box?.addEventListener("keydown", keep);
    box?.querySelector<HTMLElement>("[data-continue]")?.focus(); // Enter goes on, never into the dashboard
    return () => box?.removeEventListener("keydown", keep);
  }, [shows, onClose]);
  if (!e || !shows) return null;
  const def = dashById(e.gauge.dash)!;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(ev) => ev.target === ref.current && ref.current.close()} aria-labelledby="step-result" data-guide="step-result" className="desk-pop m-auto w-[min(600px,calc(100vw/var(--app-zoom)-24px))] rounded-[14px] border border-[#C9CED8] bg-white p-0 text-left shadow-[0_24px_64px_rgba(17,24,39,0.35)] backdrop:bg-[rgba(17,24,39,0.5)]">
      <div className="@container p-5">
        <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#15803D]"><Icon name="checkCircle" size={16} />Step {n} complete</p>
        <h2 id="step-result" className="mt-1.5 text-[19px] font-bold leading-tight tracking-[-0.012em] text-[#111827]">You changed the {def.name}</h2>
        <p className="mb-4 mt-1 text-[14px] leading-snug text-[#3F4757]">{e.gauge.title}</p>
        <BeforeAfter e={e} />
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => { ref.current?.close(); openTool(`dash|${def.id}`); }} className={`${button} border border-[#C7CBF5] bg-[#F7F8FF] text-[#4338CA] hover:bg-[#EEF0FF]`}>Open dashboard</button>
          <button type="button" data-continue onClick={() => ref.current?.close()} className={`${button} bg-[#4338CA] text-white hover:bg-[#3730A3]`}>Continue</button>
        </div>
      </div>
    </dialog>
  );
}
