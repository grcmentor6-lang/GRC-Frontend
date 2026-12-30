"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { userKey } from "@/lib/token";
import { comingSession, sessionWhen, useMentorSessions } from "@/lib/mentor-sessions";
import { Icon } from "@/components/ui/icon";
import { api, ApiError } from "@/lib/api";

/**
 * The three one-to-one calls with a human mentor (owner, 9 Dec 2026): 30 minutes on Microsoft Teams, one after every
 * four weeks, by date. The learner picks a time here; the server (api/mentor_sessions.py) checks they are enrolled,
 * that the session has opened and is not used, and creates the appointment in Microsoft Bookings, which sends the
 * Teams invitation and the reminders. The first booking gives them a mentor, in turn, who keeps all three. There is no public booking link anywhere, so nothing can be copied and shared.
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
  // Next = the first session not yet held. All held: the last one stays on show.
  const held = (x: { startsAt: string | null }) => !!x.startsAt && new Date(x.startsAt).getTime() + data.minutes * 60_000 < now;
  const next = data.sessions.find((x) => !held(x));
  const cur = next ?? data.sessions[data.sessions.length - 1];
  const call = `${data.minutes}-min 1:1 ${data.mentor ? `with ${data.mentor} ` : ""}on Microsoft Teams`;
  const booked = !!next?.startsAt;
  const open = !!next && !booked && next.n === data.bookable;
  const date = cur.startsAt ? new Date(cur.startsAt) : open ? new Date(now) : localDay(cur.opensOn);
  const inDays = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  const rel = inDays <= 0 ? "today" : inDays === 1 ? "tomorrow" : `in ${inDays} days`;
  const pill = !next ? "All held" : booked ? rel : open ? "Open now" : inDays > 0 ? `Opens ${rel}` : "Opening soon";
  const short = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const others = data.sessions.filter((x) => x !== cur).map((x) =>
    held(x) ? `Session ${x.n} held ${short(new Date(x.startsAt!))}`
      : x.startsAt ? `Session ${x.n} booked ${short(new Date(x.startsAt))}`
      : localDay(x.opensOn).getTime() > now ? `Session ${x.n} opens ${short(localDay(x.opensOn))}`
      : `Session ${x.n} opens after session ${x.n - 1}`).join(" · ");
  const button = "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 text-[12.5px] font-semibold tracking-tight text-indigo-700 no-underline transition-[background-color,transform] duration-150 hover:bg-indigo-50 active:scale-[0.97] disabled:opacity-60";

  // The spotlight in the Dashboard banner (owner's reference, 15 Dec 2026): one session at a time, the next one.
  return (
    <div id="mentor-sessions" className="shrink-0 scroll-mt-20 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-sm lg:w-[440px] xl:w-[540px]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15"><Icon name="chat" size={15} /></span>
        <h2 className="min-w-0 flex-1 text-[14px] font-semibold tracking-tight">{next ? "Your next mentor session" : "Your mentor sessions"}</h2>
        <span className="shrink-0 rounded-full bg-amber-200 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-amber-900">{pill}</span>
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-3.5">
        <div className="w-[62px] shrink-0 overflow-hidden rounded-xl bg-white text-center shadow-sm">
          <div className="bg-amber-500 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white">{date.toLocaleDateString(undefined, { month: "short" })}</div>
          <div className="pt-1 text-[23px] font-bold leading-none tabular-nums text-indigo-900">{String(date.getDate()).padStart(2, "0")}</div>
          <div className="pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-indigo-600">{date.toLocaleDateString(undefined, { weekday: "short" })}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold tracking-tight">Session {cur.n} · after week {cur.n * 4}</div>
          <div className="mt-0.5 text-[12.5px] tracking-tight text-indigo-100/90">
            {cur.startsAt
              ? `${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} · ${call}`
              : `${call} · bring your doubts`}
          </div>
        </div>
        {booked && next?.joinUrl && <a href={next.joinUrl} target="_blank" rel="noopener noreferrer" className={`${button} max-sm:w-full`}>Join on Teams</a>}
        {open && slots === null && (
          <button type="button" onClick={openPicker} disabled={busy} className={`${button} max-sm:w-full`}>
            <Icon name="calendar" size={13} /> {busy ? "Finding times" : `Book session ${cur.n}`}
          </button>
        )}
      </div>
      {slots !== null && (
        <div className="mt-3.5 flex flex-wrap items-end gap-2.5">
          {slots.length === 0 ? (
            <p className="text-[12.5px] tracking-tight text-indigo-100">{data.mentor ? `${data.mentor} has no free time` : "No mentor has a free time"} in the next two weeks. Please look again tomorrow.</p>
          ) : (
            <>
              <label className="flex flex-col gap-1 text-[12px] font-medium tracking-tight text-indigo-100">
                Pick a time (shown in your local time)
                <select value={pick} onChange={(e) => setPick(e.target.value)} className="focus-ring h-9 rounded-lg bg-white px-2.5 text-[13px] text-slate-900">
                  {[...days].map(([day, times]) => (
                    <optgroup key={day} label={day}>
                      {times.map((x) => <option key={x} value={x}>{when(x)}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <button type="button" onClick={book} disabled={busy || !pick} className={button}>{busy ? "Booking" : "Confirm booking"}</button>
            </>
          )}
          <button type="button" onClick={() => setSlots(null)} className="focus-ring h-9 rounded-lg px-2 text-[12.5px] font-medium tracking-tight text-indigo-100 hover:text-white">Cancel</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2.5 text-[12.5px] tracking-tight text-rose-100">{error}</p>}
      <div className="mt-3.5 flex items-center gap-3">
        <span className="flex shrink-0 gap-1" aria-hidden>
          {data.sessions.map((x) => <span key={x.n} className={`h-1.5 w-6 rounded-full ${held(x) ? "bg-emerald-400" : x === next ? "bg-amber-300" : "bg-white/30"}`} />)}
        </span>
        <span className="min-w-0 text-[12px] tracking-tight text-indigo-100/90">{others}</span>
      </div>
      <p className="mt-2.5 text-[12px] leading-relaxed tracking-tight text-indigo-100/90">
        {data.mentor ? `${data.mentor} is your mentor for all three sessions and can read the work you have submitted.` : "Your first booking gives you a mentor for all three sessions. They can read the work you have submitted."}
      </p>
    </div>
  );
}

/**
 * On the Working Desk (owner, 11 Dec 2026), because learners live there and may not open the Dashboard for days: a
 * card at the bottom right, the way a meeting notification arrives. It shows a booked session in the day before it
 * starts, with its Teams link, and otherwise a session that has opened and is not booked. It sits above "Ask your
 * mentor" and covers a corner of the work, so both can be closed; closing is remembered per session and account, and
 * the bell keeps the item. Not one of the fourteen forms (docs/FORM_LANGUAGE.md): it is app chrome, like a toast.
 * Motion: seen a handful of times in twelve weeks, so one short entrance (rise and fade, 220ms, strong ease-out);
 * reduced motion keeps the fade only.
 */
export function MentorSessionNotice() {
  const { data } = useMentorSessions();
  const reduce = useReducedMotion();
  const [now] = useState(() => Date.now());
  const [closed, setClosed] = useState<string | null>(null);
  const coming = comingSession(data, now, 1);
  const n = coming ? coming.n : data?.bookable ?? null;
  const key = `grcmentor:mentor-session-closed:${userKey()}:${coming ? coming.startsAt : `open-${n}`}`;
  if (!data || n === null || closed === key || (typeof window !== "undefined" && localStorage.getItem(key))) return null;
  const close = () => { localStorage.setItem(key, "1"); setClosed(key); };
  const action = "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-[12.5px] font-semibold tracking-tight text-white no-underline transition-[background-color,transform] duration-150 hover:bg-indigo-700 active:scale-[0.97]";
  return (
    <motion.div
      role="status"
      data-mentor-session={coming ? "soon" : "open"}
      initial={{ opacity: 0, transform: reduce ? "none" : "translateY(12px)" }}
      animate={{ opacity: 1, transform: reduce ? "none" : "translateY(0px)" }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="fixed bottom-[84px] right-5 z-[60] w-[340px] rounded-2xl bg-white p-4 shadow-[0_18px_44px_-18px_rgba(30,27,75,0.45)] ring-1 ring-slate-200 print:hidden max-sm:inset-x-3 max-sm:bottom-[196px] max-sm:w-auto"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white"><Icon name={coming ? "calendar" : "chat"} size={16} /></span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-indigo-600">{coming ? "Mentor session soon" : "Mentor session open"}</div>
          <div className="mt-0.5 text-[14px] font-semibold leading-snug tracking-tight text-slate-900">
            {coming ? `Session ${n} is ${sessionWhen(coming.startsAt, now).replace(/^T/, "t").replace(", ", " at ")}` : `You can book session ${n} now`}
          </div>
        </div>
        <button type="button" onClick={close} aria-label="Close" className="focus-ring -mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Icon name="x" size={14} /></button>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed tracking-tight text-slate-600">
        {coming
          ? `Your ${data.minutes}-minute call with a human mentor, on Microsoft Teams. Have your questions ready.`
          : `A ${data.minutes}-minute call with a human mentor on Microsoft Teams, to clear your doubts. Pick a time that suits you.`}
      </p>
      <div className="mt-3 flex items-center gap-2">
        {coming?.joinUrl
          ? <a href={coming.joinUrl} target="_blank" rel="noopener noreferrer" className={action}>Join on Teams</a>
          : <Link href="/app#mentor-sessions" className={action}>{coming ? "See it on your Dashboard" : `Book session ${n}`}</Link>}
        <button type="button" onClick={close} className="focus-ring h-9 rounded-lg px-2.5 text-[12.5px] font-medium tracking-tight text-slate-600 hover:text-slate-900">{coming ? "Dismiss" : "Not now"}</button>
      </div>
    </motion.div>
  );
}
