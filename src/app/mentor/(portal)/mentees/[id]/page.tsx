"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BandFact, PageBand } from "@/components/app/page-band";
import { MenteeWeeks, Tests, lateCount } from "@/components/mentor/mentee-work";
import { JoinLink, LoadFailed, Loading, sessionLine } from "@/components/mentor/parts";
import { averageScore, recordCounts } from "@/lib/desk-record";
import { isoDmy } from "@/lib/dates";
import { menteeWork, weekNow, type MenteeWork } from "@/lib/mentor";
import { ApiError } from "@/lib/api";
import { stepKey } from "@/lib/desk/progress";

/** One mentee's submitted work, the latest week first. Read-only, and only what they have handed in. */
export default function MenteePage() {
  const { id } = useParams<{ id: string }>();
  const [work, setWork] = useState<MenteeWork | null>(null);
  const [error, setError] = useState<"failed" | "gone" | null>(null);
  const [now] = useState(() => Date.now());
  useEffect(() => {
    let live = true;
    menteeWork(id).then((w) => live && setWork(w), (e) => live && setError(e instanceof ApiError && (e.status === 404 || e.status === 422) ? "gone" : "failed"));
    return () => { live = false; };
  }, [id]);

  const back = <Link href="/mentor" className="focus-ring-stage rounded text-[14px] font-medium text-[var(--stage-dim)] underline underline-offset-2 hover:text-white">All mentees</Link>;
  if (error === "gone")
    return (
      <div className="grid justify-items-center gap-2 py-16 text-center">
        <p className="text-[15px] font-medium text-[#111827]">This person is not one of your mentees.</p>
        <Link href="/mentor" className="focus-ring rounded text-[14px] font-medium text-indigo-700 underline underline-offset-2">All mentees</Link>
      </div>
    );
  if (error) return <LoadFailed what="This mentee's work" />;
  if (!work) return <Loading />;

  const { mentee, minutes, desk, progress, scores } = work;
  const c = recordCounts(desk, progress);
  const average = averageScore(scores);
  const week = weekNow(mentee.startDate, now);
  const late = mentee.startDate ? lateCount(work, now) : 0;
  // Weeks with something handed in, or already reached by date: a week still ahead of them has nothing to say.
  const weeks = desk.weeks.filter((w) => (mentee.startDate && (!week || w.n <= week)) || desk.order.some((t) => desk.tasks[t].week === w.n && (progress.submitted[t] || desk.tasks[t].steps.some((s) => progress.done[stepKey(t, s.n)])))).reverse();
  return (
    <div className="space-y-4">
      <PageBand
        top={back}
        title={<span className="[overflow-wrap:anywhere]">{mentee.name}</span>}
        facts={
          <>
            <BandFact label="Tasks submitted" value={c.tasksSubmitted} of={c.tasks} tone={c.tasksSubmitted ? "green" : "plain"} />
            <BandFact label="Steps done" value={c.stepsDone} of={c.steps} />
            {average !== null && <BandFact label="Average auto score" value={average} of={100} />}
          </>
        }
        action={<JoinLink sessions={mentee.sessions} minutes={minutes} now={now} className="btn-stage" />}
      >
        <p>
          {week ? `Week ${week} of 12. ` : ""}{mentee.startDate ? `Started ${isoDmy(mentee.startDate)}. ` : ""}
          {sessionLine(mentee.sessions, minutes, now)}.
          {late > 0 && ` ${late} ${late === 1 ? "task is" : "tasks are"} past the planned date and not submitted.`}
        </p>
      </PageBand>
      {c.stepsDone === 0 && Object.keys(progress.submitted).length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#C9CFD9] bg-white px-5 py-6 text-[15px] text-[#3F4757]">{mentee.name} has not handed anything in yet. Each step appears here once they complete it.</p>
      ) : (
        <>
          <Tests tests={work.tests} week={week ?? 12} />
          <MenteeWeeks work={work} weeks={weeks} now={now} />
        </>
      )}
    </div>
  );
}
