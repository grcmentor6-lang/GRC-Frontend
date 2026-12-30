"use client";

import Link from "next/link";
import { submissionText } from "@/lib/desk/work";
import { stepTable, type WorkTable } from "@/lib/desk/work-table";
import { dueDate, fmtDay, type Desk, type Task } from "@/lib/desk/model";
import { stepKey, taskStatus, type Progress } from "@/lib/desk/progress";
import { ScoreBreakdown } from "@/components/app/score-breakdown";
import { NOT_SCORED, fmtWhen, type ScoreBreakdown as Breakdown } from "@/lib/desk-record";
import type { Scores } from "@/lib/desk/badges";
import { OrgName } from "@/lib/desk/org-tone";

/**
 * Submitted work, week by week and task by task: My Submissions (app/app/submissions) and a mentor's view of one mentee
 * (app/mentor). `mentor` leaves out what is not handed in yet (drafts, tasks not begun) and every way into the learner's
 * own desk, and opens a table step to the cells the learner filled.
 */
type View = { desk: Desk; progress: Progress; start: Date; scores: Scores | null; menteeId: string; mentor?: boolean };

export function SubmissionWeeks({ weeks, breakdowns, ...view }: View & { weeks: Desk["weeks"]; breakdowns: Record<string, Breakdown> | null }) {
  const { desk, progress, start, mentor } = view;
  return (
    <>
      {weeks.map((w) => (
        <section key={w.n} aria-labelledby={`wk-${w.n}`} className="space-y-2">
          <h2 id={`wk-${w.n}`} className="text-[12px] font-semibold text-[#3F4757]">
            Week {w.n} · <span className="normal-case tracking-normal text-[#5B6474]">{w.th}</span>
          </h2>
          {(() => {
            const wk = desk.order.map((id) => desk.tasks[id]).filter((t) => t.week === w.n);
            const todo = wk.filter((t) => !handedIn(desk, progress, t, mentor));
            return (
              <>
                {wk.filter((t) => !todo.includes(t)).map((t) => <TaskRecord key={t.id} {...view} task={t} breakdown={breakdowns?.[t.id]} />)}
                {todo.length > 0 && (
                  <p className="rounded-xl border border-[#E9ECF1] bg-white px-4 py-2.5 text-[13px] text-[#5B6474]">
                    Nothing handed in yet for{" "}
                    {todo.map((t, i) => (
                      <span key={t.id}>
                        {i > 0 && (i === todo.length - 1 ? " and " : ", ")}
                        {mentor ? <span className="font-mono font-semibold text-[#3F4757]">{t.id}</span> : <Link href={`/app/desk#${t.id}`} className="font-mono font-semibold text-[#4338CA] no-underline hover:underline">{t.id}</Link>}
                        <span className="text-[#6B7280]"> (due {fmtDay(dueDate(start, t.dueDay))})</span>
                      </span>
                    ))}
                    .
                  </p>
                )}
              </>
            );
          })()}
        </section>
      ))}
    </>
  );
}

/** Keys this learner has saved under a step ("T5.1-3", "T5.1-3#ref") — their own work, not what the screen pre-fills. */
const savedUnder = (p: Progress, prefix: string) =>
  [p.done, p.picks, p.answers, p.acks, p.logs, p.rowChecks ?? {}].some((m) => Object.keys(m).some((k) => k === prefix || k.startsWith(`${prefix}#`)));
/**
 * A step's line, only from what the learner saved: a step that is neither done nor holds keys of its own
 * shows nothing. submissionText now skips a register nobody typed in; this keeps any other pre-filled
 * screen from reading as handed in.
 */
const lineOf = (desk: Desk, p: Progress, task: Task, menteeId?: string) =>
  task.steps.map((s) => {
    const k = stepKey(task.id, s.n);
    const isDone = !!p.done[k];
    return { s, isDone, text: isDone || savedUnder(p, k) ? submissionText(desk, p, task, s, menteeId) : "" };
  });
/** Anything of this task's on record: a step done, work saved under a step, or the task submitted. A mentor is not shown drafts. */
const handedIn = (desk: Desk, p: Progress, task: Task, mentor?: boolean) => !!p.submitted[task.id] || lineOf(desk, p, task).some((l) => l.isDone || (!mentor && l.text));

function TaskRecord({ task, progress, desk, start, scores, menteeId, mentor, breakdown }: View & { task: Task; breakdown?: Breakdown }) {
  const st = taskStatus(progress, task);
  const n = task.steps.filter((s) => progress.done[stepKey(task.id, s.n)]).length;
  const lines = lineOf(desk, progress, task, menteeId).filter((l) => l.isDone || !mentor);
  const chip =
    st === "submitted" ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]" : st === "started" ? "border-[#C7CBF5] bg-[#EEF0FF] text-[#3730A3]" : "border-[#DDE1E8] bg-[#F7F8FA] text-[#3F4757]";
  const label = st === "submitted" ? `Submitted ${fmtWhen(progress.submitted[task.id])}` : st === "started" ? "In progress" : "Not started";
  return (
    <article className="overflow-hidden rounded-xl border border-[#DDE1E8] bg-white">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#DDE1E8] px-4 py-2.5">
        <span className="rounded bg-[#111827] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-white">{task.id}</span>
        <h3 className="min-w-0 flex-1 text-[14.5px] font-semibold text-[#111827]">{task.title}</h3>
        <span className="text-[12.5px]"><OrgName org={task.org} orgs={desk.orgs} size={14} /></span>
        <span className="text-[12px] text-[#5B6474] tabular-nums">
          {n}/{task.steps.length} steps · due {fmtDay(dueDate(start, task.dueDay))}
        </span>
        <span className={`whitespace-nowrap rounded-md border px-[7px] py-0.5 text-[12px] font-semibold ${chip}`}>{label}</span>
        <TaskScore score={scores?.[task.id]} />
        {!mentor && <Link href={`/app/desk#${task.id}`} className="text-[12.5px] font-medium text-[#4338CA] no-underline hover:underline">Open in desk</Link>}
      </header>
      {lines.every((l) => !l.isDone && !l.text) ? (
        <p className="px-4 py-3 text-[13px] text-[#6B7280]">Nothing handed in yet.</p>
      ) : (
        <ol>
          {lines.map(({ s, isDone, text }) => (
            <li key={s.n} className="grid grid-cols-[40px_minmax(0,2fr)_minmax(0,3fr)] items-start gap-3 border-b border-[#E9ECF1] px-4 py-2.5 text-[13px] last:border-b-0 max-md:grid-cols-[32px_minmax(0,1fr)]">
              <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1 text-[12px] font-bold tabular-nums ${isDone ? "bg-[#16A34A] text-white" : "bg-[#EEF0F4] text-[#5B6474]"}`}>{s.n}</span>
              <span className="text-[#111827]">{s.kind === "do" ? s.t : s.t.replace(/^decide( for each row)?:\s*/i, "").replace(/^./, (c) => c.toUpperCase())}</span>
              <span className={`max-md:col-start-2 ${text ? "text-[#3F4757]" : "text-[#6B7280]"}`}>
                {/* Typed but not marked complete is a draft, not a hand-in: say so. */}
                {text && !isDone && <span className="mr-1.5 rounded-md border border-dashed border-[#C9CFD9] px-1 text-[11px] font-semibold text-[#5B6474]">Draft</span>}
                {text || (isDone ? "Done" : "—")}
                {mentor && <CellsOf t={stepTable(desk, progress, task, s)} />}
              </span>
            </li>
          ))}
        </ol>
      )}
      {breakdown && <ScoreBreakdown b={breakdown} mentor={mentor} />}
    </article>
  );
}

/** A submitted task's released score (GET /me/record), or why it has none. Nothing before submission or while loading. */
function TaskScore({ score }: { score: number | null | undefined }) {
  if (score === undefined) return null;
  return score === null ? (
    <span className="text-[12px] text-[#6B7280]">{NOT_SCORED}</span>
  ) : (
    <span title="Automated score, released at submission: the share of this task's keyed items that match the answer key. No person marked it." className="whitespace-nowrap rounded-md border border-[#DDE1E8] bg-white px-[7px] py-0.5 font-mono text-[12px] font-semibold tabular-nums text-[#111827]">
      Auto score {score}
    </span>
  );
}

/** The cells a learner filled in a table step, closed until asked for: a task can hold a dozen of them. */
function CellsOf({ t }: { t: WorkTable | null }) {
  if (!t) return null;
  return (
    <details className="mt-1.5">
      <summary className="cursor-pointer text-[12.5px] font-medium text-[#4338CA]">See what they filled in ({t.r.length} {t.r.length === 1 ? "row" : "rows"})</summary>
      <div tabIndex={0} role="region" aria-label="What they filled in" className="focus-ring mt-2 overflow-x-auto rounded-md border border-[#DDE1E8]">
        <table className="w-full border-collapse text-left text-[12.5px] leading-relaxed">
          <thead>
            <tr className="bg-[#F7F8FA]">{t.h.map((h, i) => <th key={i} className="border-b border-[#DDE1E8] px-2.5 py-1.5 align-bottom font-semibold text-[#3F4757]">{h}</th>)}</tr>
          </thead>
          <tbody>
            {t.r.map((r, i) => (
              <tr key={i} className="border-t border-[#EEF0F3] align-top first:border-t-0">
                {r.map((c, k) => <td key={k} className={`px-2.5 py-1.5 text-[#111827] ${c.length > 40 ? "min-w-[220px]" : ""}`}>{c || <span className="text-[#6B7280]">Empty</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
