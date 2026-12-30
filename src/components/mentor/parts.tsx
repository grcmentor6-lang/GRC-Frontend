"use client";

import { sessionWhen } from "@/lib/mentor-sessions";
import { nextSession, type MenteeSession } from "@/lib/mentor";

/** What both portal pages use: waiting, a failed load, and where a mentee's three sessions stand. */
export const Loading = () => <div aria-busy="true" className="h-40 animate-pulse rounded-xl bg-slate-200/60" />;

export function LoadFailed({ what }: { what: string }) {
  return (
    <div role="alert" className="grid justify-items-center gap-2 py-16 text-center">
      <p className="text-[15px] font-medium text-[#111827]">{what} did not load.</p>
      <p className="text-[14px] text-[#5B6474]">Check your connection, then try again.</p>
      <button type="button" onClick={() => location.reload()} className="focus-ring mt-1 h-10 rounded-md bg-indigo-600 px-4 text-[14px] font-medium text-white hover:bg-indigo-700">Try again</button>
    </div>
  );
}

/** "Session 2: Tomorrow, 3:00 PM", or how many have been held when none is coming up. Times are the mentor's own. */
export function sessionLine(sessions: MenteeSession[], minutes: number, now: number): string {
  const next = nextSession(sessions, minutes, now);
  if (next) return `Session ${next.n}: ${sessionWhen(next.startsAt, now)}`;
  return sessions.length ? `${sessions.length} of 3 sessions held, none booked` : "No session booked";
}

export function JoinLink({ sessions, minutes, now, className }: { sessions: MenteeSession[]; minutes: number; now: number; className: string }) {
  const url = nextSession(sessions, minutes, now)?.joinUrl;
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" className={className}>Join on Teams</a> : null;
}
