"use client";

import { isoDmy } from "@/lib/dates";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Card } from "@/components/ui/primitives";
import { BandFact, Block, PageBand } from "@/components/app/page-band";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/components/auth/auth-provider";
import { useDeskRecord } from "@/lib/desk-record";
import { ALL_WEEKS_OPEN } from "@/lib/flags";
import { planOf, dueText, type DueState, type PlanTask } from "@/lib/desk-plan";
import { OrgMarks } from "@/lib/desk/org-tone";
import { HandInsByWeek } from "@/components/app/pace-charts";
import { ExamsCard } from "@/components/app/exams-card";
import type { Desk } from "@/lib/desk/model";
import { useMentorSessions, type MentorSession } from "@/lib/mentor-sessions";

const MotionLink = motion.create(Link);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (iso: string) => new Date(`${iso}T00:00:00`);

/** A task's hand-in recolours by where it stands: green in, red overdue, amber today, indigo ahead, grey not open yet. */
const TONE: Record<DueState, { label: string; dot: string; bar: string; avatar: string; accent: string }> = {
  submitted: { label: "Submitted", dot: "bg-emerald-500", accent: "bg-emerald-500", bar: "bg-emerald-50 text-emerald-700 ring-emerald-100", avatar: "bg-emerald-50 text-emerald-600 ring-emerald-100" },
  overdue: { label: "Overdue", dot: "bg-rose-500", accent: "bg-rose-500", bar: "bg-rose-50 text-rose-700 ring-rose-100", avatar: "bg-rose-50 text-rose-600 ring-rose-100" },
  today: { label: "Due today", dot: "bg-amber-500", accent: "bg-amber-500", bar: "bg-amber-50 text-amber-700 ring-amber-100", avatar: "bg-amber-50 text-amber-600 ring-amber-100" },
  upcoming: { label: "Due", dot: "bg-indigo-500", accent: "bg-indigo-500", bar: "bg-indigo-50 text-indigo-700 ring-indigo-100", avatar: "bg-indigo-50 text-indigo-600 ring-indigo-100" },
  "not-reached": { label: "Not started yet", dot: "bg-slate-400", accent: "bg-slate-400", bar: "bg-slate-100 text-slate-600 ring-slate-200", avatar: "bg-slate-100 text-slate-500 ring-slate-200" },
  "not-open": { label: "Week not open yet", dot: "bg-slate-400", accent: "bg-slate-400", bar: "bg-slate-100 text-slate-600 ring-slate-200", avatar: "bg-slate-100 text-slate-500 ring-slate-200" },
};

const listV: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } };
const itemV: Variants = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.26, ease: "easeOut" } } };

function buildCells(year: number, month: number): Date[] {
  const startDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((startDow + daysInMonth) / 7) * 7;
  const start = new Date(year, month, 1 - startDow);
  return Array.from({ length: total }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function relativeDay(iso: string, todayISO: string): string {
  const diff = Math.round((parseISO(iso).getTime() - parseISO(todayISO).getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff <= 7) return `In ${diff} days`;
  if (diff < -1 && diff >= -7) return `${-diff} days ago`;
  return isoDmy(iso);
}

function EventCard({ t, reduce, orgs }: { t: PlanTask; reduce: boolean; orgs: Desk["orgs"] }) {
  const v = TONE[t.state];
  return (
    <MotionLink
      href={`/app/desk#${t.id}`}
      variants={itemV}
      whileHover={reduce ? undefined : { y: -2 }}
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className="group relative flex gap-3 rounded-xl p-3 pl-4 ring-1 ring-slate-200 bg-white no-underline overflow-hidden hover:ring-slate-300/90 hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.4)]"
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${v.accent}`} />
      <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ring-1 ${v.avatar}`}><Icon name={t.state === "submitted" ? "check" : "bolt"} size={15} /></span>
      <div className="min-w-0 flex-1">
        <span className="text-[13px] font-semibold text-slate-600">{v.label} · week {t.week}</span>
        <div className="text-[12.5px] font-medium text-slate-800 tracking-tight leading-snug mt-0.5 group-hover:text-slate-950"><OrgMarks org={t.org} orgs={orgs} /> {t.id} · {t.title}</div>
        <div className="flex items-center gap-1.5 mt-1.5 text-[10.5px] text-slate-500">
          <span>{t.stepsDone} of {t.steps} steps · {dueText(t)}</span>
          <span className="inline-flex items-center gap-0.5 font-medium text-slate-400 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">Open<Icon name="arrowRight" size={11} /></span>
        </div>
      </div>
    </MotionLink>
  );
}

/** A mentor session on its day: the booked call at its local time, or the first day an unbooked one can be booked.
 *  Sky, a hue no due state uses, so a call with a person never reads as a hand-in. */
function SessionCard({ s }: { s: MentorSession }) {
  const time = s.startsAt && new Date(s.startsAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const link = "focus-ring mt-1.5 inline-flex items-center gap-1 rounded text-[11.5px] font-semibold text-sky-700 no-underline hover:text-sky-900";
  return (
    <div className="relative flex gap-3 overflow-hidden rounded-xl bg-white p-3 pl-4 ring-1 ring-slate-200">
      <span className="absolute bottom-0 left-0 top-0 w-1 bg-sky-500" />
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-sky-100"><Icon name="chat" size={15} /></span>
      <div className="min-w-0 flex-1">
        <span className="text-[13px] font-semibold text-slate-600">{time ? "Mentor session booked" : "Mentor session opens"}</span>
        <div className="mt-0.5 text-[12.5px] font-medium leading-snug tracking-tight text-slate-800">
          {time ? `Session ${s.n} at ${time}, on Microsoft Teams` : `Session ${s.n} can be booked from this day`}
        </div>
        {s.joinUrl
          ? <a href={s.joinUrl} target="_blank" rel="noopener noreferrer" className={link}>Join on Teams<Icon name="arrowRight" size={11} /></a>
          : <Link href="/app#mentor-sessions" className={link}>{time ? "See it on your Dashboard" : "Book on your Dashboard"}<Icon name="arrowRight" size={11} /></Link>}
      </div>
    </div>
  );
}

/** The desk's own timeline: each task's hand-in date (your start date + its due day), from this account's desk work. */
export default function CalendarPage() {
  const { user } = useAuth();
  const { state, desk, progress, start, retry } = useDeskRecord();
  const reduce = !!useReducedMotion();
  const noStart = !user?.startDate;
  const plan = useMemo(() => (desk && !noStart ? planOf(desk, progress, start, ALL_WEEKS_OPEN || user?.role === "admin") : []), [desk, progress, start, noStart, user?.role]);

  // The band's figures: the task in hand (the first not submitted and open) and the week it sits in.
  const nextDue = plan.find((t) => t.state !== "submitted" && t.state !== "not-open");
  const weekNow = nextDue?.week ?? 0;

  const today = new Date();
  const todayISO = toISO(today);
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [dir, setDir] = useState(1);
  const [selected, setSelected] = useState<string | null>(todayISO);

  const byDate = useMemo(() => {
    const map = new Map<string, PlanTask[]>();
    for (const t of plan) {
      const k = toISO(t.due);
      map.set(k, [...(map.get(k) ?? []), t]);
    }
    return map;
  }, [plan]);

  // Mentor sessions: a booked call on its own day (the reader's time zone), an unbooked one on the day it opens.
  const mentor = useMentorSessions().data;
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, MentorSession[]>();
    for (const s of mentor?.sessions ?? []) {
      const k = s.startsAt ? toISO(new Date(s.startsAt)) : s.opensOn;
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return map;
  }, [mentor]);

  const cells = useMemo(() => buildCells(cursor.y, cursor.m), [cursor]);
  const selectedEvents = selected ? byDate.get(selected) ?? [] : [];
  const selectedSessions = selected ? sessionsByDate.get(selected) ?? [] : [];
  const monthCount = useMemo(() => plan.filter((t) => t.due.getFullYear() === cursor.y && t.due.getMonth() === cursor.m).length, [plan, cursor]);
  const overdue = plan.filter((t) => t.state === "overdue");

  const shift = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setDir(delta);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };
  const goToday = () => {
    setDir(today.getFullYear() * 12 + today.getMonth() >= cursor.y * 12 + cursor.m ? 1 : -1);
    setCursor({ y: today.getFullYear(), m: today.getMonth() });
    setSelected(todayISO);
  };

  if (state === "loading") {
    // Shaped like the page: the band, then the month and the side column.
    return (
      <div className="page-shell space-y-4" aria-busy="true" aria-label="Loading your calendar">
        <div className="stage h-[236px] rounded-xl" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="h-[520px] rounded-xl bg-slate-100 xl:col-span-2" />
          <div className="h-48 rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={false}
      className="page-shell space-y-4"
    >
      <PageBand
        title="Calendar"
        facts={
          desk ? (
            <>
              <BandFact label="Tasks submitted" value={plan.filter((t) => t.state === "submitted").length} of={desk.order.length} />
              {nextDue ? <BandFact label={`${nextDue.id}, ${dueText(nextDue).toLowerCase()}`} tone={nextDue.state === "overdue" ? "rose" : "plain"} value={<span className="text-[18px] tracking-normal">{isoDmy(toISO(nextDue.due))}</span>} /> : <BandFact label="Next due date" value="None yet" />}
              <BandFact label="Week you are in" value={weekNow || "0"} of={desk.weeks.length} />
            </>
          ) : undefined
        }
        object={
          // The programme's weeks as blocks, as tall as the steps each holds. A finished week is green, the one in hand
          // indigo, the rest blank.
          desk ? (
            <>
              <Block x={0} z={-10} w={330} h={6} d={96} tone="blank" />
              {desk.weeks.map((w, k) => {
                const ids = desk.order.filter((id) => desk.tasks[id].week === w.n);
                const steps = ids.reduce((n, id) => n + desk.tasks[id].steps.length, 0);
                const done = ids.length > 0 && ids.every((id) => progress.submitted[id]);
                return <Block key={w.n} x={8 + k * 27} z={20} y={6} w={20} h={Math.max(14, steps * 5)} d={40} tone={done ? "green" : w.n === weekNow ? "steel" : "blank"} i={k + 1}><span className="self-end pb-1 font-mono text-[11px]">{w.n}</span></Block>;
              })}
            </>
          ) : undefined
        }
      >
        <p>{noStart ? "Your task due dates, once you pick your start date." : `When each Working Desk task is due, counted from your start date (${isoDmy(user!.startDate!.slice(0, 10))}).`}</p>
      </PageBand>

      <ul aria-label="What the dots mean" className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1.5 p-0 text-[13px] text-slate-600">
        {(["upcoming", "today", "submitted", "overdue", "not-reached", ...(plan.some((t) => t.state === "not-open") ? ["not-open"] : [])] as DueState[]).map((s) => (
          <li key={s} className="inline-flex items-center gap-1.5"><span aria-hidden className={`h-2 w-2 rounded-full ${TONE[s].dot}`} /> {TONE[s].label}</li>
        ))}
        {sessionsByDate.size > 0 && <li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-sky-500" /> Mentor session</li>}
      </ul>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2 overflow-hidden" pad={false}>
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-baseline gap-2.5 overflow-hidden">
              <motion.h2 key={`${cursor.y}-${cursor.m}`} initial={reduce ? false : { opacity: 0, x: dir * 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="text-[16px] font-semibold tracking-[-0.01em] text-slate-900 tabular-nums">{MONTHS[cursor.m]} {cursor.y}</motion.h2>
              {monthCount > 0 && <span className="text-[11.5px] font-medium text-slate-400">{monthCount} task{monthCount === 1 ? "" : "s"} due</span>}
            </div>
            <div className="inline-flex items-center rounded-lg ring-1 ring-slate-200 overflow-hidden">
              <button onClick={() => shift(-1)} aria-label="Previous month" className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors border-r border-slate-200 active:scale-95"><Icon name="chevronLeft" size={16} /></button>
              <button onClick={goToday} className="h-8 px-3 text-[12px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors border-r border-slate-200">Today</button>
              <button onClick={() => shift(1)} aria-label="Next month" className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors active:scale-95"><Icon name="chevronDown" size={16} className="-rotate-90" /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 bg-slate-50/70 border-y border-slate-100">
            {DOW.map((d) => (
              <div key={d} className="text-[10px] font-semibold tracking-[0.06em] uppercase text-slate-400 text-center py-2">{d}</div>
            ))}
          </div>
          <motion.div
            key={`${cursor.y}-${cursor.m}`}
            initial={reduce ? false : { opacity: 0, x: dir * 26 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="grid grid-cols-7 gap-px bg-slate-100"
          >
            {cells.map((dt) => {
              const iso = toISO(dt);
              const inMonth = dt.getMonth() === cursor.m;
              const weekend = dt.getDay() === 0 || dt.getDay() === 6;
              const dayEvents = byDate.get(iso) ?? [];
              const daySessions = sessionsByDate.get(iso) ?? [];
              const isToday = iso === todayISO;
              const isSel = iso === selected;
              const bg = !inMonth ? "bg-slate-50/50" : weekend ? "bg-slate-50/40" : "bg-white";
              return (
                <button
                  key={iso}
                  onClick={() => setSelected(iso)}
                  aria-pressed={isSel}
                  aria-label={parseISO(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
                  className={`group relative min-h-[88px] p-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 ${bg} hover:bg-slate-50`}
                >
                  {isSel && (
                    <motion.span
                      layoutId="cal-selected"
                      className="absolute inset-[2px] rounded-lg ring-2 ring-indigo-400 bg-indigo-50/70 pointer-events-none"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42 }}
                    />
                  )}
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className={`inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded-full text-[11.5px] tabular-nums transition-colors ${isToday ? "bg-indigo-600 text-white font-semibold" : isSel ? "bg-indigo-100 text-indigo-700 font-semibold" : inMonth ? "text-slate-700 group-hover:text-slate-900" : "text-slate-300"}`}>{dt.getDate()}</span>
                      <span className="flex items-center gap-0.5">
                        {daySessions.length > 0 && !isSel && <span className="w-1.5 h-1.5 rounded-full mr-0.5 xl:hidden bg-sky-500" />}
                        {dayEvents.length > 0 && !isSel && <span className={`w-1.5 h-1.5 rounded-full mr-0.5 xl:hidden ${TONE[dayEvents[0].state].dot}`} />}
                      </span>
                    </div>
                    <div className="mt-1 space-y-1">
                      {daySessions.map((s) => (
                        <div key={s.n} className={`hidden xl:flex items-center gap-1 px-1.5 h-[17px] rounded-md text-[9.5px] font-medium ring-1 truncate ${s.startsAt ? "bg-sky-600 text-white ring-sky-600" : "bg-sky-50 text-sky-700 ring-sky-100"}`}>
                          <span className="truncate">{s.startsAt ? `Mentor session ${s.n}` : `Session ${s.n} opens`}</span>
                        </div>
                      ))}
                      {dayEvents.slice(0, 3).map((t) => (
                        <div key={t.id} className={`hidden xl:flex items-center gap-1 px-1.5 h-[17px] rounded-md text-[9.5px] font-medium ring-1 ${TONE[t.state].bar} truncate`}>
                          <span className={`w-1 h-1 rounded-full shrink-0 ${TONE[t.state].dot}`} />
                          <span className="truncate">{t.id} due</span>
                        </div>
                      ))}
                      {dayEvents.length > 3 && <div className="hidden xl:block text-[9.5px] font-medium text-slate-400 px-1.5">+{dayEvents.length - 3} more</div>}
                    </div>
                  </div>
                </button>
              );
            })}
          </motion.div>
        </Card>

        <div className="space-y-5">
          {state === "failed" ? (
            <Card>
              <div className="text-[13px] font-medium text-slate-700">Your saved desk work did not load.</div>
              <div className="text-[12px] text-slate-500 mt-1">It is safe on the server. Check your connection, then try again.</div>
              <button onClick={retry} className="mt-3 h-9 px-4 rounded-lg bg-indigo-600 text-white text-[12.5px] font-semibold">Try again</button>
            </Card>
          ) : noStart ? (
            <Card>
              <div className="flex flex-col items-center text-center py-7">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 ring-1 ring-indigo-100 flex items-center justify-center text-indigo-400 mb-3"><Icon name="calendar" size={22} /></div>
                <div className="text-[13px] font-medium text-slate-700">No dates yet</div>
                <div className="text-[12px] text-slate-500 mt-1 max-w-xs leading-relaxed">Open the Working Desk and pick the day your 12 weeks begin. Each task&apos;s due date then appears here.</div>
                <Link href="/app/desk" className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 text-white text-[12.5px] font-semibold tracking-tight no-underline hover:bg-indigo-700 transition-colors">
                  Go to Working Desk <Icon name="arrowRight" size={13} />
                </Link>
              </div>
            </Card>
          ) : (
            <Card>
              <div className="flex items-start justify-between gap-3 mb-3.5">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-indigo-500">{selected ? relativeDay(selected, todayISO) : "—"}</div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900 leading-tight mt-0.5">{selected ? parseISO(selected).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) : "Select a day"}</h2>
                </div>
              </div>
              {selectedSessions.length > 0 && <div className={`space-y-2.5 ${selectedEvents.length ? "mb-2.5" : ""}`}>{selectedSessions.map((s) => <SessionCard key={s.n} s={s} />)}</div>}
              {selectedSessions.length > 0 && selectedEvents.length === 0 ? null : selectedEvents.length === 0 ? (
                <div className="flex flex-col items-center text-center py-6">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 ring-1 ring-slate-200 flex items-center justify-center text-slate-300 mb-2.5"><Icon name="calendar" size={18} /></div>
                  <div className="text-[12.5px] font-medium text-slate-600">No task due this day</div>
                  <div className="text-[11.5px] text-slate-400 mt-0.5">Pick a marked day to see its task.</div>
                </div>
              ) : (
                <motion.div key={selected} variants={listV} initial="hidden" animate="show" className="space-y-2.5">
                  {selectedEvents.map((t) => <EventCard key={t.id} t={t} reduce={reduce} orgs={desk!.orgs} />)}
                </motion.div>
              )}
            </Card>
          )}

          {desk && <ExamsCard desk={desk} />}

          {overdue.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Icon name="alertTriangle" size={14} className="text-rose-500" />
                <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">Overdue</h2>
              </div>
              <motion.div variants={listV} initial="hidden" animate="show" className="space-y-2.5">
                {overdue.map((t) => <EventCard key={t.id} t={t} reduce={reduce} orgs={desk!.orgs} />)}
              </motion.div>
            </Card>
          )}
        </div>
      </div>

      {desk && !noStart && state === "ready" && <HandInsByWeek desk={desk} p={progress} plan={plan} />}
    </motion.div>
  );
}
