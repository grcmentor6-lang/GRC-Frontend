"use client";

import "@/app/app/desk/desk.css";
import "./mentee-view.css";
import { useMemo, useState, type ReactNode } from "react";
import { MachineTag } from "@/components/app/machine-note";
import { Thread } from "@/components/desk/chat";
import { Ctx, type DeskCtx } from "@/components/desk/desk-context";
import { HowTo, thenLabel } from "@/components/desk/how-to";
import { NOT_SCORED, fmtWhen, type ScoreBreakdown, type ScoreItem } from "@/lib/desk-record";
import { DeskIdentityOf } from "@/lib/desk/identity";
import { dueDate, fmtDay, splitKr, type Desk, type Step, type Task } from "@/lib/desk/model";
import { optionOrder, relabel, shown } from "@/lib/desk/option-order";
import { OrgName } from "@/lib/desk/org-tone";
import { stepKey, type Progress } from "@/lib/desk/progress";
import type { MenteeWork } from "@/lib/mentor";
import { StepView } from "./step-view";

/**
 * One mentee's work as their mentor reads it. The steps are the mentee's own desk, only read (step-view.tsx), in their
 * names and option letters; around them the portal adds what a mentor needs: the score, what each step earned, and a
 * list of what went wrong. Every result and reason is one the mentee has already been shown; nothing is graded here.
 */
const pts = (n: number) => (Math.round(n * 10) / 10).toString();
const begun = (p: Progress, t: Task) => !!p.submitted[t.id] || t.steps.some((s) => p.done[stepKey(t.id, s.n)]);
const nothing = () => {};

export function MenteeWeeks({ work, weeks }: { work: MenteeWork; weeks: Desk["weeks"] }) {
  const { desk, progress, start, identity } = work;
  const latest = Object.entries(progress.submitted).sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0];
  // The desk with every action taken out: nothing saves and nothing is asked of the server (`frozen`).
  const ctx = useMemo<DeskCtx>(() => ({
    desk, progress, start, here: null, frozen: true, free: false, liveTest: null, isOpen: () => true, taskLock: () => null, stepLock: () => null,
    update: nothing, complete: nothing, openTask: nothing, openTool: nothing, view: nothing, closeTool: nothing, openTest: nothing, endTest: nothing,
  }), [desk, progress, start]);
  return (
    <DeskIdentityOf.Provider value={identity}>
      <Ctx.Provider value={ctx}>
        <p className="m-0 text-[14px] text-[#3F4757]">
          Each step below is the screen the mentee worked on. <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 font-medium text-[#14532D]">Green</span> is what they chose or wrote. Right and wrong are said in words.
        </p>
        {weeks.map((w) => {
          const tasks = desk.order.map((id) => desk.tasks[id]).filter((t) => t.week === w.n);
          const todo = tasks.filter((t) => !begun(progress, t));
          return (
            <section key={w.n} aria-labelledby={`wk-${w.n}`} className="space-y-2.5">
              <h2 id={`wk-${w.n}`} className="m-0 pt-2 text-[15px] font-semibold text-[#111827]">Week {w.n}: <span className="font-normal text-[#3F4757]">{w.th}</span></h2>
              {tasks.filter((t) => !todo.includes(t)).map((t) => <TaskWork key={t.id} task={t} work={work} open={t.id === latest} />)}
              {todo.length > 0 && (
                <p className="m-0 rounded-xl border border-[#E9ECF1] bg-white px-4 py-3 text-[14px] text-[#5B6474] sm:px-5">
                  Not started: {todo.map((t) => `${t.id} ${t.title} (due ${fmtDay(dueDate(start, t.dueDay))})`).join("; ")}.
                </p>
              )}
            </section>
          );
        })}
      </Ctx.Provider>
    </DeskIdentityOf.Provider>
  );
}

function TaskWork({ task, work, open }: { task: Task; work: MenteeWork; open: boolean }) {
  const { desk, progress, start, scores, breakdowns } = work;
  const [step, setStep] = useState(0);
  const at = progress.submitted[task.id];
  const b = breakdowns[task.id];
  const done = task.steps.filter((s) => progress.done[stepKey(task.id, s.n)]).length;
  const msgs = task.inj.filter((id) => progress.msgs[id]);
  const itemsOf = (s: Step) => b?.items.filter((i) => i.id === s.did || i.id === stepKey(task.id, s.n)) ?? [];
  const goTo = (item: ScoreItem) => {
    const s = task.steps.find((x) => itemsOf(x).includes(item));
    if (s) setStep(s.n);
    // Once the step is open: its row moves when the one open before it closes.
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(s ? `${task.id}-act-${s.n}` : `msg-${item.id}`)?.scrollIntoView({ block: "start" })));
  };
  return (
    <details open={open} className="group overflow-hidden rounded-xl border border-[#DDE1E8] bg-white">
      <summary className="focus-ring flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-[#F7F8FC] sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="rounded bg-[#111827] px-1.5 py-0.5 font-mono text-[12.5px] font-semibold text-white">{task.id}</span>
        <span className="min-w-[14rem] flex-1">
          <h3 className="m-0 text-[16px] font-semibold text-[#111827]">{task.title}</h3>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-[13.5px] text-[#5B6474]">
            <OrgName org={task.org} orgs={desk.orgs} size={14} />
            <span>{at ? `Submitted ${fmtWhen(at)}` : `In progress, ${done} of ${task.steps.length} steps done, due ${fmtDay(dueDate(start, task.dueDay))}`}</span>
          </span>
        </span>
        <span className="flex items-center gap-4">
          {b && <Tally b={b} />}
          {at && typeof scores[task.id] === "number" && <span className="text-[13.5px] text-[#5B6474]"><strong className="font-mono text-[22px] font-semibold tabular-nums text-[#111827]">{scores[task.id]}</strong> of 100</span>}
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-[#5B6474] transition-transform group-open:rotate-180 motion-reduce:transition-none"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </summary>
      <div className="grid gap-x-10 gap-y-4 border-t border-[#E9ECF1] bg-[#F7F8FC] px-4 py-4 sm:px-5 lg:grid-cols-2">
        <div>
          <h4 className="m-0 text-[14px] font-semibold text-[#111827]">What the task is</h4>
          <p className="m-0 mt-1 text-[14.5px] leading-relaxed text-[#3F4757]">{task.obj}</p>
          {task.krs.length > 0 && (
            <>
              <p className="m-0 mt-2 text-[14px] text-[#3F4757]">The results it asks for:</p>
              <ul className="m-0 mt-0.5 list-disc space-y-0.5 pl-5 text-[14px] leading-relaxed text-[#3F4757]">{task.krs.map((k) => <li key={k}>{splitKr(k).text}</li>)}</ul>
            </>
          )}
        </div>
        <div>
          <h4 className="m-0 text-[14px] font-semibold text-[#111827]">How it is scored</h4>
          <p className="m-0 mt-1 text-[14.5px] leading-relaxed text-[#3F4757]">{b ? scoredHow(b) : at ? `${NOT_SCORED}.` : "The score comes when they submit the task. Right and wrong already show on the answers checked so far."}</p>
          {b && <MachineTag label="Automated · checked against the answer key · no person marked it" className="mt-2" />}
        </div>
      </div>
      {b?.items.some((i) => i.fraction < 1) && <LostPoints task={task} b={b} work={work} onOpen={goTo} />}
      <div className="desk-panel @container border-t border-[#DDE1E8]">
        <HowTo
          task={task}
          focus={step}
          onFocus={setStep}
          locked={false}
          mark={(s) => <StepMark items={itemsOf(s)} checked={checkedSoFar(progress, task, s)} done={!!progress.done[stepKey(task.id, s.n)]} />}
          renderStep={(s) => (
            <>
              <Scoring items={itemsOf(s)} submitted={!!at} />
              <StepView task={task} s={s} />
            </>
          )}
        />
      </div>
      {msgs.length > 0 && (
        <div className="mentee-view space-y-3 border-t border-[#DDE1E8] px-4 py-4 sm:px-5">
          <h4 className="m-0 text-[14px] font-semibold text-[#111827]">Inbox messages in this task</h4>
          {msgs.map((id) => {
            const item = b?.items.find((i) => i.id === id);
            return (
              <div key={id} className="space-y-1.5">
                {item && <p className="m-0 flex items-center gap-2 text-[13.5px] text-[#3F4757]"><Verdict f={item.fraction} /><Points items={[item]} /></p>}
                <Thread id={id} task={task} locked />
              </div>
            );
          })}
        </div>
      )}
    </details>
  );
}

/** "7 answers are checked, each worth 14.3 points: …" The rule the mentee's guide gives, with this task's numbers. */
function scoredHow(b: ScoreBreakdown) {
  const n = b.items.length;
  const tables = b.items.some((i) => i.kind === "rows");
  return `${n === 1 ? "One answer is checked, worth all 100 points" : `${n} answers are checked, each worth ${pts(100 / n)} points out of 100`}.${tables ? " A table earns the share of its rows that are right." : ""} What they wrote in their own words is not scored.`;
}

function Tally({ b }: { b: ScoreBreakdown }) {
  const right = b.items.filter((i) => i.fraction === 1).length;
  const wrong = b.items.filter((i) => i.fraction === 0).length;
  const part = b.items.length - right - wrong;
  return <span className="text-[13.5px] text-[#3F4757]">{[`${right} right`, part ? `${part} partly right` : "", wrong ? `${wrong} wrong` : ""].filter(Boolean).join(", ")}</span>;
}

/** Right, partly right or wrong, in words. Green is kept for what the mentee did, so right is plain here. */
const Verdict = ({ f }: { f: number }) => (
  <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-[12.5px] font-semibold ${f === 1 ? "border-[#C9CFD9] bg-white text-[#111827]" : f ? "border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]" : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"}`}>
    <svg aria-hidden viewBox="0 0 12 12" className="size-3"><path d={f === 1 ? "m2 6.5 2.6 2.6L10 3.4" : f ? "M2.5 6h7" : "m3 3 6 6M9 3 3 9"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    {f === 1 ? "Right" : f ? "Partly right" : "Wrong"}
  </span>
);
const sum = (items: ScoreItem[], k: "earned" | "worth") => items.reduce((t, i) => t + i[k], 0);
const Points = ({ items }: { items: ScoreItem[] }) => <span className="whitespace-nowrap text-[13px] text-[#5B6474]"><strong className="font-mono font-semibold tabular-nums text-[#111827]">{pts(sum(items, "earned"))}</strong> of {pts(sum(items, "worth"))} points</span>;

/** The share right of what a step's checks have already shown the mentee, before the task is submitted and scored. */
function checkedSoFar(p: Progress, task: Task, s: Step): number | null {
  const pick = s.did ? p.decisions?.[s.did]?.correct : undefined;
  const rows = Object.values(p.rowChecks?.[stepKey(task.id, s.n)]?.rows ?? {}).map((r) => r.correct);
  const all = [...(s.kind === "pick" ? [pick] : []), ...rows].filter((c) => typeof c === "boolean");
  return all.length ? all.filter(Boolean).length / all.length : null;
}

/** What a step's row also says to a mentor: its result and points, or that it carries none. */
function StepMark({ items, checked, done }: { items: ScoreItem[]; checked: number | null; done: boolean }) {
  if (items.length) return <span className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5"><Verdict f={sum(items, "earned") / sum(items, "worth")} /><Points items={items} /></span>;
  if (checked !== null) return <span><Verdict f={checked} /></span>;
  return <span className="text-[13px] text-[#5B6474]">{done ? "Not scored" : "Not done yet"}</span>;
}

/** Above an open step: how its points were made. */
function Scoring({ items, submitted }: { items: ScoreItem[]; submitted: boolean }) {
  if (!items.length && !submitted) return null;
  return (
    <div className="space-y-1 border-t border-[#E9ECF1] bg-[#EEF0F4] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#3F4757]">
      {items.map((i) => (
        <p key={i.id} className="m-0"><strong className="font-semibold text-[#111827]">{i.kind === "rows" ? "The table" : "The question"}: {pts(i.earned)} of {pts(i.worth)} points.</strong>{" "}
          {i.kind === "rows" ? `${i.rowsRight} of ${i.rowsTotal} rows are right, and each row is worth an equal share.` : i.fraction === 1 ? "They chose the best option." : "They did not choose the best option, and there are no part marks for a question."}</p>
      ))}
      {!items.length && <p className="m-0">This step adds no points and takes none away.</p>}
    </div>
  );
}

/** What went wrong, first thing under the task: read before a call. Each opens its step. */
function LostPoints({ task, b, work, onOpen }: { task: Task; b: ScoreBreakdown; work: MenteeWork; onOpen: (i: ScoreItem) => void }) {
  return (
    <div className="border-t border-[#E9ECF1] px-4 py-4 sm:px-5">
      <h4 className="m-0 text-[14px] font-semibold text-[#111827]">Where they lost points</h4>
      <ul className="m-0 mt-1.5 list-none divide-y divide-[#E9ECF1] p-0">
        {b.items.filter((i) => i.fraction < 1).map((i) => ({ i, s: task.steps.find((x) => i.id === x.did || i.id === stepKey(task.id, x.n)) })).sort((x, y) => (x.s?.n ?? 99) - (y.s?.n ?? 99)).map(({ i, s }) => {
          return (
            <li key={i.id} className="py-2.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <button type="button" onClick={() => onOpen(i)} className="focus-ring rounded text-left text-[14.5px] font-semibold text-[#3730A3] underline underline-offset-2 hover:text-[#111827]">{s ? `Step ${s.n}` : "Inbox message"}</button>
                <span className="min-w-0 flex-1 basis-[16rem] text-[14.5px] text-[#111827]">{s ? (i.kind === "rows" && s.kind === "pick" ? thenLabel(task, s) : i.title) : `From ${work.desk.inj[i.id]?.sender ?? "the Inbox"}`}</span>
                <span className="flex items-center gap-2"><Verdict f={i.fraction} /><Points items={[i]} /></span>
              </div>
              <Wrong i={i} s={s} work={work} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const stop = (t: string) => t.replace(/[.\s]+$/, "") + ".";
/** One wrong item: what they gave, what was right, why. A question's options in the mentee's own letters. */
function Wrong({ i, s, work }: { i: ScoreItem; s?: Step; work: MenteeWork }) {
  const line = "m-0 mt-1 max-w-[110ch] text-[14px] leading-relaxed text-[#3F4757]";
  if (i.kind === "rows") {
    // A long table's wrong rows would bury the next item: three here, all of them in the step.
    const rows = i.wrong.length > 4 ? i.wrong.slice(0, 3) : i.wrong;
    return (
      <>
        {rows.map((w, k) => <p key={k} className={line}><strong className="font-semibold text-[#111827]">{w.label}:</strong> they chose {stop(w.pick || "nothing")} The answer is {stop(w.best)} {w.why}</p>)}
        {rows.length < i.wrong.length && <p className={line}>{i.wrong.length - rows.length} more wrong rows are in the step.</p>}
      </>
    );
  }
  const opts = (i.kind === "inbox" ? work.desk.inj[i.id]?.options : s?.opt) ?? [];
  const order = optionOrder(work.identity.menteeId, i.id, opts.length);
  const fb = work.progress.decisions?.[i.id];
  const say = (c = ""): ReactNode => (c === "report" ? "to report the message" : <>{shown(order, c)}, “{opts[c.charCodeAt(0) - 65]}”</>);
  return i.wrong.map((w, k) => (
    <p key={k} className={line}>They chose {say(w.pick.split(":")[0])}. The best was {say(w.best.split(":")[0])}. {relabel(w.why || fb?.why || i.why, order)}</p>
  ));
}
