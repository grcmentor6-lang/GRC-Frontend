"use client";

import { BandFact, Block, Leaf, PageBand } from "@/components/app/page-band";

import Link from "next/link";
import { useDeskIdentity } from "@/lib/desk/identity";
import { SubmissionWeeks } from "@/components/app/submission-weeks";
import { recordCounts, recordEmpty, useDeskRecord, useScoreBreakdowns, useTaskScores } from "@/lib/desk-record";

/**
 * My Submissions — everything the mentee has handed in, week by week and task by task: each step's
 * typed work, the option taken, the rows decided, the parts read, and where each task stands. It reads
 * this account's saved desk work (desk_progress, via lib/desk-record), the same store the Working Desk
 * writes; Reports reads the same counts.
 */
export default function SubmissionsPage() {
  const { state, desk, progress, start, weeks, retry } = useDeskRecord();
  const scores = useTaskScores();
  const breakdowns = useScoreBreakdowns();
  const { menteeId } = useDeskIdentity(); // a pick in the learner's letter
  if (state === "failed")
    return (
      <div className="page-shell grid justify-items-center gap-2 py-16 text-center">
        <p className="text-[14px] font-medium text-[#111827]">Your submissions did not load.</p>
        <p className="text-[13px] text-[#5B6474]">Your work is safe on the server. Check your connection, then try again.</p>
        <button type="button" onClick={retry} className="mt-1 rounded bg-[#111827] px-3 py-1.5 text-[13px] font-medium text-white">Try again</button>
      </div>
    );
  if (state === "loading" || !desk) return <div className="page-shell"><div className="h-40 animate-pulse rounded-md bg-slate-100" aria-busy="true" /></div>;

  const c = recordCounts(desk, progress);
  const empty = recordEmpty(progress);
  return (
    <div className="page-shell space-y-4">
      <PageBand
        title="My Submissions"
        facts={
          <>
            <BandFact label="Tasks submitted" value={c.tasksSubmitted} of={c.tasks} tone={c.tasksSubmitted ? "green" : "plain"} />
            <BandFact label="Steps done" value={c.stepsDone} of={c.steps} />
            <BandFact label="Decisions made" value={c.decisionsDone} of={c.decisions} />
            <BandFact label="Weeks open" value={weeks.length} of={desk.weeks.length} />
          </>
        }
        action={<Link href="/app/desk" className="btn-stage">Open the Working Desk</Link>}
        object={
          // An open file drawer: a folder leaf for each task, in order. Green is submitted, indigo has steps done, the
          // rest are blank.
          <>
            <Block x={6} z={-70} w={308} h={54} d={210} tone="blank" />
            {desk.order.map((id, k) => {
              const t = desk.tasks[id];
              const begun = t.steps.some((st) => progress.done[`${id}-${st.n}`]);
              return <Leaf key={id} x={22} z={-150 + k * 8.2} y={20 + (k % 3) * 5} w={276} h={62} tone={progress.submitted[id] ? "green" : begun ? "steel" : "blank"} i={Math.min(k, 12)} lean={-8} />;
            })}
          </>
        }
      >
        <p>Everything you have handed in on the Working Desk, step by step. Change a step from the desk until its task is submitted. Scores are automated: no person marks your work. <Link href="/app/guide#checking">How grading works</Link></p>
      </PageBand>

      {empty && (
        <p className="border border-dashed border-[#C9CFD9] bg-white px-4 py-3 text-[13px] text-[#3F4757]">
          You have not handed anything in yet. Each step you complete on the Working Desk appears here, under its task, as you do it.
        </p>
      )}

      <SubmissionWeeks desk={desk} progress={progress} start={start} weeks={weeks} scores={scores} breakdowns={breakdowns} menteeId={menteeId} />
    </div>
  );
}
