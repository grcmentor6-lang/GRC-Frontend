"use client";

import "@/app/app/desk/desk.css";
import "./mentee-view.css";
import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { MachineTag } from "@/components/app/machine-note";
import { Thread } from "@/components/desk/chat";
import { DashStrip } from "@/components/desk/dash-strip";
import { Ctx, type DeskCtx, type ViewItem } from "@/components/desk/desk-context";
import { HowTo, stepCopy } from "@/components/desk/how-to";
import { ToolWindow } from "@/components/desk/tool-modal";
import { Toolbar } from "@/components/desk/toolbar";
import { Viewer } from "@/components/desk/viewer";
import { weekReached } from "@/lib/desk-plan";
import { NOT_SCORED, fmtWhen, type ScoreBreakdown, type ScoreItem } from "@/lib/desk-record";
import { DeskIdentityOf } from "@/lib/desk/identity";
import { dueDate, fmtDay, splitKr, weekOpen, type Desk, type Step, type Task } from "@/lib/desk/model";
import { optionOrder, relabel, shown } from "@/lib/desk/option-order";
import { OrgName } from "@/lib/desk/org-tone";
import { stepKey, type Progress } from "@/lib/desk/progress";
import { regOf } from "@/lib/desk/registers";
import type { Here } from "@/lib/desk/tools";
import type { MenteeTest, MenteeWork } from "@/lib/mentor";
import { attemptsLine } from "@/lib/desk/kc";
import { StepView } from "./step-view";

/**
 * One mentee's work as their mentor reads it. The steps are the mentee's own desk, only read (step-view.tsx), in their
 * names and option letters; around them the portal adds what a mentor needs: the score, what each step earned, and a
 * list of what went wrong. Every result and reason is one the mentee has already been shown; nothing is graded here.
 */
const pts = (n: number) => (Math.round(n * 10) / 10).toString();
const begun = (p: Progress, t: Task) => !!p.submitted[t.id] || t.steps.some((s) => p.done[stepKey(t.id, s.n)]);
const nothing = () => {};
/** "due Sun 03-JAN-2027", or "was due" once that day is over. Not "overdue": the desk keeps that word for the task in hand. */
const pastDue = (due: Date, now: number) => new Date(now).setHours(0, 0, 0, 0) > due.getTime();
const dueSays = (start: Date, t: Task, now: number) => `${pastDue(dueDate(start, t.dueDay), now) ? "was due" : "due"} ${fmtDay(dueDate(start, t.dueDay))}`;
/** How many tasks are past their planned date and not handed in: a mentor's first question before a call. */
export const lateCount = ({ desk, progress, start }: MenteeWork, now: number) => desk.order.filter((id) => !progress.submitted[id] && pastDue(dueDate(start, desk.tasks[id].dueDay), now)).length;

export function MenteeWeeks({ work, weeks, now }: { work: MenteeWork; weeks: Desk["weeks"]; now: number }) {
  const { desk, progress, start, identity } = work;
  const latest = Object.entries(progress.submitted).sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0];
  // The step last opened: the toolbar and the dashboards mark what it uses, as they did for the mentee.
  const [here, setHere] = useState<Here | null>(null);
  // Each window keeps the step it was opened from, so opening another step never changes what a window shows.
  const [windows, setWindows] = useState<{ key: string; at: Here | null }[]>([]);
  const [viewing, setViewing] = useState<ViewItem | null>(null);
  // The desk with every action taken out but looking: nothing saves and nothing is asked of the server (`frozen`).
  const ctxAt = useMemo(() => {
    const isDash = (k: string) => k.startsWith("dash|");
    return (at: Here | null): DeskCtx => {
      // One dashboard at a time, and a document takes the library's place: the desk's own rules (desk-app.tsx openTool).
      const openTool = (key: string) => setWindows((w) => [...w.filter((x) => x.key !== key && !(isDash(key) && isDash(x.key)) && !(key.startsWith("doc|") && x.key === "policies|Policy Library") && !(key.startsWith("page|") && x.key === "learn|Reference pages")), { key, at }]);
      return {
        desk, progress, start, here: at, frozen: true, free: false, liveTest: null, taskLock: () => null, stepLock: () => null,
        isOpen: (w) => weekOpen(w, start) || weekReached(desk, progress, w),
        openTool, view: (item) => (item.kind === "tool" ? openTool(item.id) : setViewing(item)),
        closeTool: (key) => setWindows((w) => w.filter((x) => x.key !== key)),
        openTask: (id) => {
          const el = document.getElementById(`task-${id}`) as HTMLDetailsElement | null;
          if (!el) return;
          setWindows([]);
          el.open = true;
          el.scrollIntoView({ block: "start" });
        },
        update: nothing, complete: nothing, openTest: nothing, endTest: nothing,
      };
    };
  }, [desk, progress, start]);
  const ctx = useMemo(() => ctxAt(here), [ctxAt, here]);
  const tasksOf = (w: Desk["weeks"][number]) => desk.order.map((id) => desk.tasks[id]).filter((t) => t.week === w.n);
  // Work first: the weeks with something in them, then one list of what was not started.
  const worked = weeks.filter((w) => tasksOf(w).some((t) => begun(progress, t)));
  const todo = weeks.flatMap(tasksOf).filter((t) => !begun(progress, t)).sort((a, b) => a.dueDay - b.dueDay);
  return (
    <DeskIdentityOf.Provider value={identity}>
      <Ctx.Provider value={ctx}>
        <p className="m-0 text-[14px] text-[#3F4757]">
          Each step below is the screen the mentee worked on. <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 font-medium text-[#14532D]">Green</span> is what they chose or wrote. Right and wrong are said in words. The toolbar below and Dashboards at the top are the mentee&rsquo;s too: open any of them to see what they saw. A lock is something they have not reached.
        </p>
        {worked.map((w) => (
            <section key={w.n} aria-labelledby={`wk-${w.n}`} className="space-y-2.5">
              <h2 id={`wk-${w.n}`} className="m-0 mb-2 pt-2 text-[15px] font-semibold text-[#111827]">Week {w.n}: <span className="font-normal text-[#3F4757]">{w.th}</span></h2>
              {tasksOf(w).filter((t) => begun(progress, t)).map((t) => <TaskWork key={t.id} task={t} work={work} open={t.id === latest} now={now} ctxAt={ctxAt} onHere={setHere} />)}
            </section>
        ))}
        {todo.length > 0 && (
          <section aria-labelledby="not-started" className="space-y-2.5">
            <h2 id="not-started" className="m-0 mb-2 pt-2 text-[15px] font-semibold text-[#111827]">Not started yet</h2>
            <ul className="m-0 list-none divide-y divide-[#E9ECF1] rounded-xl border border-[#DDE1E8] bg-white p-0 text-[14px] text-[#3F4757]">
              {todo.map((t) => (
                <li key={t.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 sm:px-5">
                  <span className="font-mono text-[12.5px] font-semibold text-[#111827]">{t.id}</span>
                  <span className="min-w-0 flex-1 basis-[14rem]">{t.title}</span>
                  <span className="text-[13.5px] text-[#5B6474]">Week {t.week}, {dueSays(start, t, now)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {/* Room for the toolbar under the last task. The desk's own dock, on the page's foot instead of the desk's. */}
        <div aria-hidden className="h-16 max-sm:h-40" />
        <div className="fixed inset-x-0 bottom-0 z-[70] sm:-right-[56px]"><Toolbar /></div>
        <DashStrip open={windows.find((x) => x.key.startsWith("dash|"))?.key.slice(5) ?? null} />
        <Viewer item={viewing} onClose={() => setViewing(null)} />
        <MotionConfig reducedMotion="user">
          <AnimatePresence>
            {windows.map(({ key, at }, i) => (
              <Ctx.Provider key={key.startsWith("dash|") ? "dash" : key} value={ctxAt(at)}>
                <ToolWindow toolKey={key} index={i} onClose={() => setWindows((w) => w.filter((x) => x.key !== key))} />
              </Ctx.Provider>
            ))}
          </AnimatePresence>
        </MotionConfig>
      </Ctx.Provider>
    </DeskIdentityOf.Provider>
  );
}

function TaskWork({ task, work, open, now, ctxAt, onHere }: { task: Task; work: MenteeWork; open: boolean; now: number; ctxAt: (at: Here | null) => DeskCtx; onHere: (at: Here | null) => void }) {
  const { desk, progress, start, scores, breakdowns } = work;
  const [step, setOpen] = useState(0);
  const setStep = (n: number) => { setOpen(n); onHere(n ? { task: task.id, n } : null); };
  const at = progress.submitted[task.id];
  const b = breakdowns[task.id];
  const done = task.steps.filter((s) => progress.done[stepKey(task.id, s.n)]).length;
  const msgs = task.inj.filter((id) => progress.msgs[id]);
  const itemsOf = (s: Step) => b?.items.filter((i) => i.id === s.did || i.id === stepKey(task.id, s.n)) ?? [];
  const checks = task.steps.map((s) => ({ s, c: checkedSoFar(progress, task, s) })).filter((x) => x.c);
  const soFar = { right: checks.reduce((n, x) => n + x.c!.right, 0), total: checks.reduce((n, x) => n + x.c!.total, 0) };
  const goTo = (s: Step | undefined, msg: string) => {
    if (s) setStep(s.n);
    // Once the step is open: its row moves when the one open before it closes.
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(s ? `${task.id}-act-${s.n}` : `msg-${msg}`)?.scrollIntoView({ block: "start" })));
  };
  return (
    <details id={`task-${task.id}`} open={open} className="group scroll-mt-20 overflow-hidden rounded-xl border border-[#DDE1E8] bg-white">
      <summary className="focus-ring flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-[#F7F8FC] sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="rounded bg-[#111827] px-1.5 py-0.5 font-mono text-[12.5px] font-semibold text-white">{task.id}</span>
        <span className="min-w-[14rem] flex-1">
          <h3 className="m-0 text-[16px] font-semibold text-[#111827]">{task.title}</h3>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-[13.5px] text-[#5B6474]">
            <OrgName org={task.org} orgs={desk.orgs} size={14} />
            <span>{at ? `Submitted ${fmtWhen(at)}` : `In progress, ${done} of ${task.steps.length} steps done, ${dueSays(start, task, now)}`}</span>
          </span>
        </span>
        <span className="flex items-center gap-4">
          {b && <Tally b={b} />}
          {!at && soFar.total > 0 && <span className="text-[13.5px] text-[#3F4757]">{soFar.right} of {soFar.total} checked so far are right</span>}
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
      {b?.items.some((i) => i.fraction < 1) && <LostPoints task={task} b={b} work={work} onOpen={(i) => goTo(task.steps.find((x) => itemsOf(x).includes(i)), i.id)} />}
      {!at && soFar.right < soFar.total && (
        <div className="border-t border-[#E9ECF1] px-4 py-4 sm:px-5">
          <h4 className="m-0 text-[14px] font-semibold text-[#111827]">What is wrong so far</h4>
          <ul className="m-0 mt-1.5 list-none divide-y divide-[#E9ECF1] p-0">
            {checks.filter((x) => x.c!.right < x.c!.total).map(({ s, c }) => (
              <li key={s.n} className="py-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <StepLink n={s.n} onClick={() => goTo(s, "")} />
                <span className="min-w-0 flex-1 basis-[16rem] text-[14.5px] text-[#111827]">{stepCopy(s).short}</span>
                <span className="text-[13.5px] text-[#3F4757]">{c!.right} of {c!.total} right</span>
                </div>
                {wrongSoFar(progress, task, s).map((i) => <Wrong key={i.id} i={i} s={s} work={work} />)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mentee-steps desk-panel @container border-t border-[#DDE1E8]">
        <HowTo
          task={task}
          focus={step}
          onFocus={setStep}
          locked={false}
          mark={(s) => <StepMark items={itemsOf(s)} checked={checkedSoFar(progress, task, s)} done={!!progress.done[stepKey(task.id, s.n)]} />}
          renderStep={(s) => (
            <>
              <Scoring items={itemsOf(s)} submitted={!!at} table={s.kind === "pick" && !!regOf(task.id, s.n)?.steps[s.n]} />
              <StepView task={task} s={s} ctxAt={ctxAt} />
            </>
          )}
        />
      </div>
      {msgs.length > 0 && (
        <div className="mentee-view space-y-3 border-t border-[#DDE1E8] px-4 py-4 sm:px-5">
          <h4 className="m-0 mb-2 text-[14px] font-semibold text-[#111827]">Inbox messages in this task</h4>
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
// Each part rounded as it is printed, so the parts add up to the total beside them.
const sum = (items: ScoreItem[], k: "earned" | "worth") => items.reduce((t, i) => t + Math.round(i[k] * 10) / 10, 0);
const Points = ({ items }: { items: ScoreItem[] }) => <span className="whitespace-nowrap text-[13px] text-[#5B6474]"><strong className="font-mono font-semibold tabular-nums text-[#111827]">{pts(sum(items, "earned"))}</strong> of {pts(sum(items, "worth"))} points</span>;

/** How many are right of what a step's checks have already shown the mentee, before the task is submitted and scored. */
function checkedSoFar(p: Progress, task: Task, s: Step): { right: number; total: number } | null {
  const pick = s.did ? p.decisions?.[s.did]?.correct : undefined;
  const rows = Object.values(p.rowChecks?.[stepKey(task.id, s.n)]?.rows ?? {}).map((r) => r.correct);
  const all = [...(s.kind === "pick" ? [pick] : []), ...rows].filter((c) => typeof c === "boolean");
  return all.length ? { right: all.filter(Boolean).length, total: all.length } : null;
}

/** The wrong ones among them, shaped as the score's own items. Each was shown to the mentee at their check. */
function wrongSoFar(p: Progress, task: Task, s: Step): Pick<ScoreItem, "id" | "kind" | "wrong" | "why">[] {
  const d = s.kind === "pick" && s.did ? p.decisions?.[s.did] : undefined;
  const rows = Object.entries(p.rowChecks?.[stepKey(task.id, s.n)]?.rows ?? {}).filter(([, r]) => r.correct === false).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }));
  return [
    ...(d?.correct === false ? [{ id: s.did!, kind: "decision" as const, why: d.why ?? "", wrong: [{ label: "", pick: d.pick, best: d.best ?? "", why: d.why ?? "" }] }] : []),
    ...(rows.length ? [{ id: stepKey(task.id, s.n), kind: "rows" as const, why: "", wrong: rows.map(([label, r]) => ({ label, pick: r.pick, best: r.best, why: r.why })) }] : []),
  ];
}

/** What a step's row also says to a mentor: its result and points, or that it carries none. */
function StepMark({ items, checked, done }: { items: ScoreItem[]; checked: { right: number; total: number } | null; done: boolean }) {
  if (items.length) return <span className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5"><Verdict f={sum(items, "earned") / sum(items, "worth")} /><Points items={items} /></span>;
  if (checked) return <span className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5"><Verdict f={checked.right / checked.total} />{checked.total > 1 && <span className="whitespace-nowrap text-[13px] text-[#5B6474]">{checked.right} of {checked.total} right</span>}</span>;
  return <span className="text-[13px] text-[#5B6474]">{done ? "Not scored" : "Not done yet"}</span>;
}

/** Above an open step: how its points were made. */
function Scoring({ items, submitted, table }: { items: ScoreItem[]; submitted: boolean; table: boolean }) {
  if (!items.length && !submitted) return null;
  return (
    <div className="space-y-1 border-t border-[#E9ECF1] bg-[#EEF0F4] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#3F4757]">
      {items.map((i) => (
        <p key={i.id} className="m-0"><strong className="font-semibold text-[#111827]">{i.kind === "rows" ? "The table" : "The question"}: {pts(i.earned)} of {pts(i.worth)} points.</strong>{" "}
          {i.kind === "rows" ? i.rowsTotal === 1 ? `Its one row is ${i.rowsRight ? "right" : "wrong"}.` : `${i.rowsRight} of ${i.rowsTotal} rows are right, and each row is worth an equal share.` : i.fraction === 1 ? "They chose the best option." : "They did not choose the best option, and there are no part marks for a question."}</p>
      ))}
      {table && items.length > 0 && items.every((i) => i.kind !== "rows") && <p className="m-0">The table under the question is not scored.</p>}
      {!items.length && <p className="m-0">This step adds no points and takes none away.</p>}
    </div>
  );
}

const StepLink = ({ n, onClick }: { n?: number; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="focus-ring rounded text-left text-[14.5px] font-semibold text-[#3730A3] underline underline-offset-2 hover:text-[#111827]">{n ? `Step ${n}` : "Inbox message"}</button>
);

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
                <StepLink n={s?.n} onClick={() => onOpen(i)} />
                <span className="min-w-0 flex-1 basis-[16rem] text-[14.5px] text-[#111827]">{s ? `${stepCopy(s).short}${s.kind === "pick" && i.kind === "rows" ? " (the table)" : ""}` : `From ${work.desk.inj[i.id]?.sender ?? "the Inbox"}`}</span>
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

/** An answer in parts ("owner · inputs · outputs"): only the parts that differ, or two long lines read the same. */
function apart(pick: string, best: string): [string, string] {
  const a = pick.split(" · "), b = best.split(" · ");
  if (a.length < 2 || a.length !== b.length || pick === best) return [pick, best];
  const at = a.map((_, k) => k).filter((k) => a[k] !== b[k]);
  return [at.map((k) => a[k]).join(" · "), at.map((k) => b[k]).join(" · ")];
}
const stop = (t: string) => t.replace(/[.\s]+$/, "") + ".";
/** One wrong item: what they gave, what was right, why. A question's options in the mentee's own letters. */
function Wrong({ i, s, work }: { i: Pick<ScoreItem, "id" | "kind" | "wrong" | "why">; s?: Step; work: MenteeWork }) {
  const line = "m-0 mt-1 max-w-[110ch] text-[14px] leading-relaxed text-[#3F4757]";
  if (i.kind === "rows") {
    // A long table's wrong rows would bury the next item: three here, all of them in the step.
    const rows = i.wrong.length > 4 ? i.wrong.slice(0, 3) : i.wrong;
    return (
      <>
        {rows.map((w, k) => {
          const [pick, best] = apart(w.pick, w.best);
          return <p key={k} className={line}><strong className="font-semibold text-[#111827]">{w.label}:</strong> they chose {stop(pick || "nothing")} The answer is {stop(best)} {w.why}</p>;
        })}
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

/** The knowledge checks and exams, one line each: those taken, and an exam already due that was not. */
export function Tests({ tests, week }: { tests: MenteeTest[]; week: number }) {
  const say = tests.filter((t) => t.attempts > 0 || (t.passMark !== null && t.week <= week));
  const weekly = tests.filter((t) => t.passMark === null && t.week <= week);
  if (!say.length && !weekly.length) return null;
  return (
    <section aria-labelledby="tests" className="rounded-xl border border-[#DDE1E8] bg-white px-4 py-3 sm:px-5">
      <h2 id="tests" className="m-0 text-[14px] font-semibold text-[#111827]">Knowledge checks and exams</h2>
      <ul className="m-0 mt-1 list-none space-y-1 p-0 text-[14px] text-[#3F4757]">
        {say.map((t) => (
          <li key={t.id}>
            <strong className="font-semibold text-[#111827]">{t.passMark === null ? `${t.title}, week ${t.week}` : t.title}:</strong>{" "}
            {t.bestScore === null ? "not taken." : `best score ${t.bestScore}%${t.passed === null ? "" : `, ${t.passed ? "passed" : "not passed"} (pass mark ${t.passMark}%)`}. ${attemptsLine(t.attempts, t.attemptsAllowed)}.`}
          </li>
        ))}
        {weekly.length > 0 && <li><strong className="font-semibold text-[#111827]">Weekly knowledge checks so far:</strong> {weekly.filter((t) => t.attempts > 0).length} of {weekly.length} taken. They are practice and carry no pass mark.</li>}
      </ul>
    </section>
  );
}
