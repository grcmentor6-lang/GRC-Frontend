"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BandFact, PageBand } from "@/components/app/page-band";
import { JoinLink, LoadFailed, Loading, sessionLine } from "@/components/mentor/parts";
import { isoDmy, whenDmy } from "@/lib/dates";
import { inOrder, mentorApi, nextSession, weekNow, type Mentee } from "@/lib/mentor";

/** The mentees whose sessions this mentor takes, the next session at the top. */
export default function MenteesPage() {
  const [data, setData] = useState<{ minutes: number; mentees: Mentee[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [now] = useState(() => Date.now());
  useEffect(() => { mentorApi.mentees().then(setData, () => setFailed(true)); }, []);
  if (failed) return <LoadFailed what="Your mentees" />;
  if (!data) return <Loading />;

  const { minutes } = data;
  const mentees = inOrder(data.mentees, minutes, now);
  const coming = mentees.filter((m) => nextSession(m.sessions, minutes, now)).length;
  return (
    <div className="space-y-4">
      <PageBand
        title="Your mentees"
        facts={<><BandFact label="Mentees" value={mentees.length} /><BandFact label="Sessions booked" value={coming} /></>}
      >
        <p>You take all three sessions with each mentee here. Open one to read the work they have submitted. Grading is automated, so there is nothing to mark.</p>
      </PageBand>

      {mentees.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#C9CFD9] bg-white px-5 py-6 text-[15px] text-[#3F4757]">
          No mentees yet. When a learner books a first session with you, they appear here and you get an email with their name.
        </p>
      ) : (
        <ul className="m-0 list-none divide-y divide-[#E9ECF1] overflow-hidden rounded-xl border border-[#DDE1E8] bg-white p-0">
          {mentees.map((m) => <Row key={m.id} m={m} minutes={minutes} now={now} />)}
        </ul>
      )}
    </div>
  );
}

function Row({ m, minutes, now }: { m: Mentee; minutes: number; now: number }) {
  const week = weekNow(m.startDate, now);
  return (
    <li className="grid items-center gap-x-8 gap-y-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto]">
      <div className="min-w-0">
        <Link href={`/mentor/mentees/${m.id}`} className="focus-ring rounded text-[16px] font-semibold text-[#111827] no-underline [overflow-wrap:anywhere] hover:text-indigo-700 hover:underline">{m.name}</Link>
        <p className="m-0 mt-0.5 text-[13.5px] text-[#5B6474]">{week ? `Week ${week} of 12` : m.startDate ? `Started ${isoDmy(m.startDate)}` : "Not started"}</p>
      </div>
      <div className="min-w-0">
        <p className="m-0 text-[14px] text-[#111827]"><span className="font-mono font-semibold tabular-nums">{m.tasksSubmitted}</span> of {m.tasksTotal} tasks submitted</p>
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E9ECF1]"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${m.tasksTotal ? (100 * m.tasksSubmitted) / m.tasksTotal : 0}%` }} /></div>
        <p className="m-0 mt-1.5 text-[13px] text-[#5B6474]">{m.lastWorkedAt ? `Last worked ${whenDmy(m.lastWorkedAt)}` : "No work yet"}</p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-[14px] text-[#111827]">{sessionLine(m.sessions, minutes, now)}</span>
        <JoinLink sessions={m.sessions} minutes={minutes} now={now} className="focus-ring rounded text-[14px] font-medium text-indigo-700 underline underline-offset-2 hover:text-indigo-900" />
      </div>
      <Link href={`/mentor/mentees/${m.id}`} aria-label={`Read ${m.name}'s submissions`} className="focus-ring inline-flex h-10 items-center justify-center rounded-md border border-[#C7CBF5] bg-white px-4 text-[14px] font-medium text-indigo-700 no-underline transition-colors hover:bg-indigo-50">Read submissions</Link>
    </li>
  );
}
