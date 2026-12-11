"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { userKey } from "@/lib/token";
import { comingSession, sessionWhen, useMentorSessions } from "@/lib/mentor-sessions";
import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { api, ApiError } from "@/lib/api";
import { fmtDay } from "@/lib/desk/model";

/**
 * The three one-to-one calls with a human mentor (owner, 9 Dec 2026): 30 minutes on Microsoft Teams, one after every
 * four weeks, by date. The learner picks a time here; the server (api/mentor_sessions.py) checks they are enrolled,
 * that the session has opened and is not used, and creates the appointment in Microsoft Bookings, which sends the
 * Teams invitation and the reminders. There is no public booking link anywhere, so nothing can be copied and shared.
 * ponytail: no cancel or move from here. A mentor does it in Bookings and this card follows on its next load.
 */
type Sessions = import("@/lib/mentor-sessions").MentorSessionsData;

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const localDay = (ymd: string) => { const [y, m, d] = ymd.split("-").map(Number); return new Date(y, m - 1, d); };
const message = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

export function MentorSessions() {
  const { data, set: setData } = useMentorSessions();
  const [slots, setSlots] = useState<string[] | null>(null); // null = picker closed
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());

  // The bell and the desk banner link to /app#mentor-sessions, and this card is not on the page until its data is.
  const shown = !!data && data.sessions.length > 0;
  useEffect(() => {
    if (shown && location.hash === "#mentor-sessions") document.getElementById("mentor-sessions")?.scrollIntoView({ block: "start" });
  }, [shown]);
  if (!data || data.sessions.length === 0) return null;

  const openPicker = async () => {
    setBusy(true); setError("");
    try {
      const r = await api.get<{ slots: string[] }>("/me/mentor-sessions/slots");
      setSlots(r.slots); setPick(r.slots[0] ?? "");
    } catch (e) { setError(message(e)); } finally { setBusy(false); }
  };
  const book = async () => {
    setBusy(true); setError("");
    try {
      setData(await api.post<Sessions>("/me/mentor-sessions/book", { start: pick, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
      setSlots(null);
    } catch (e) {
      setError(message(e));
      if (e instanceof ApiError && e.status === 409) void openPicker(); // the time went: show what is free now
    } finally { setBusy(false); }
  };

  const days = new Map<string, string[]>();
  for (const s of slots ?? []) {
    const day = new Date(s).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
    days.set(day, [...(days.get(day) ?? []), s]);
  }
  const button = "focus-ring inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-indigo-600 text-white text-[12.5px] font-semibold tracking-tight no-underline hover:bg-indigo-700 transition-colors disabled:opacity-50";

  return (
    <div id="mentor-sessions" className="scroll-mt-20">
    <Card>
      <div className="flex items-center gap-2 mb-1">
        <Icon name="chat" size={15} className="text-indigo-500" />
        <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">One-to-one mentor sessions</h2>
      </div>
      <p className="text-[12.5px] text-slate-500 tracking-tight leading-relaxed mb-3.5 max-w-2xl">
        Three {data.minutes}-minute calls with a human mentor on Microsoft Teams, one after every four weeks. Bring your doubts and
        questions. The mentor does not grade your work. Book each session once; the invitation with the Teams link comes by email.
      </p>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {data.sessions.map(({ n, opensOn, startsAt, joinUrl }) => (
          <li key={n} className="flex flex-col gap-2 rounded-xl p-3.5 ring-1 ring-slate-200 bg-slate-50/60">
            <div className="text-[13px] font-semibold tracking-tight text-slate-900">Session {n} · after week {n * 4}</div>
            {startsAt ? (
              new Date(startsAt).getTime() + data.minutes * 60_000 < now ? (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600 tracking-tight"><Icon name="check" size={11} /> Held {when(startsAt)}</span>
              ) : (
                <>
                  <span className="text-[12.5px] text-slate-700 tracking-tight">Booked for <strong className="font-semibold text-slate-900">{when(startsAt)}</strong></span>
                  {joinUrl && (
                    <a href={joinUrl} target="_blank" rel="noopener noreferrer" className={button}>Join on Teams</a>
                  )}
                </>
              )
            ) : n === data.bookable ? (
              slots === null && (
                <button type="button" onClick={openPicker} disabled={busy} className={button}>
                  <Icon name="calendar" size={13} /> {busy ? "Finding times" : `Book session ${n}`}
                </button>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600 tracking-tight">
                <Icon name="lock" size={11} /> {localDay(opensOn).getTime() <= now ? `Opens after session ${n - 1} is booked` : `Opens ${fmtDay(localDay(opensOn))}`}
              </span>
            )}
          </li>
        ))}
      </ol>
      {slots !== null && (
        <div className="mt-3.5 flex flex-wrap items-end gap-3">
          {slots.length === 0 ? (
            <p className="text-[12.5px] text-slate-600 tracking-tight">No mentor has a free time in the next two weeks. Please look again tomorrow.</p>
          ) : (
            <>
              <label className="flex flex-col gap-1 text-[12px] font-medium text-slate-700 tracking-tight">
                Pick a time for session {data.bookable} (shown in your local time)
                <select value={pick} onChange={(e) => setPick(e.target.value)} className="focus-ring h-9 rounded-lg bg-white px-2.5 text-[13px] text-slate-900 ring-1 ring-slate-300">
                  {[...days].map(([day, times]) => (
                    <optgroup key={day} label={day}>
                      {times.map((s) => <option key={s} value={s}>{when(s)}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <button type="button" onClick={book} disabled={busy || !pick} className={button}>{busy ? "Booking" : "Confirm booking"}</button>
            </>
          )}
          <button type="button" onClick={() => setSlots(null)} className="focus-ring h-9 px-2 text-[12.5px] font-medium text-slate-600 tracking-tight hover:text-slate-900">Cancel</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2.5 text-[12.5px] text-rose-700 tracking-tight">{error}</p>}
    </Card>
    </div>
  );
}

/**
 * On the Working Desk (owner, 11 Dec 2026), because learners live there and may not open the Dashboard for days:
 * a booked session in the day before it starts, with its Teams link, and otherwise a session that has opened and is
 * not booked. A plain notice like AccessBanner, not one of the fourteen forms. "Hide" on the second is remembered per
 * session and account, because the sessions are optional and a notice that cannot be put away turns into wallpaper;
 * the reminder of a call the learner booked themselves cannot be hidden and goes when the call is over.
 */
export function MentorSessionBanner() {
  const { data } = useMentorSessions();
  const [now] = useState(() => Date.now());
  const n = data?.bookable ?? null;
  const key = `grcmentor:mentor-session-hidden:${userKey()}:${n}`;
  const [hidden, setHidden] = useState<string | null>(null);
  const bar = "flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#DDE1E8] bg-[#F7F8FA] px-4 py-2 text-[13px] text-[#374151]";
  const link = "focus-ring rounded font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-900";
  const coming = comingSession(data, now, 1);
  if (coming)
    return (
      <div role="status" data-mentor-session-soon={coming.n} className={bar}>
        <span>Your mentor session {coming.n} is <strong className="font-semibold text-[#111827]">{sessionWhen(coming.startsAt, now).replace(/^T/, "t").replace(", ", " at ")}</strong> on Microsoft Teams.</span>
        {coming.joinUrl
          ? <a href={coming.joinUrl} target="_blank" rel="noopener noreferrer" className={link}>Join on Teams</a>
          : <Link href="/app#mentor-sessions" className={link}>See it on your Dashboard</Link>}
      </div>
    );
  if (n === null || hidden === key || (typeof window !== "undefined" && localStorage.getItem(key))) return null;
  return (
    <div role="status" data-mentor-session={n} className={bar}>
      <span>Mentor session {n} is open: a {data!.minutes}-minute call with a human mentor on Microsoft Teams, to clear your doubts.</span>
      <Link href="/app#mentor-sessions" className={link}>Book it on your Dashboard</Link>
      <button type="button" onClick={() => { localStorage.setItem(key, "1"); setHidden(key); }} className="focus-ring ml-auto rounded px-1.5 text-[12.5px] font-medium text-[#6B7280] hover:text-[#111827]">Hide</button>
    </div>
  );
}
