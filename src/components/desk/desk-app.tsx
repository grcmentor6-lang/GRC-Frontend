"use client";

import { AccessBanner } from "@/components/app/access-banner";
import { MentorSessionNotice } from "@/components/app/mentor-sessions";
import { ALL_WEEKS_OPEN, deskOpenFor } from "@/lib/flags";
import { stepGate, taskGate } from "@/lib/desk/locks";
import { Icon } from "@/components/ui/icon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setDeskOpener } from "@/lib/desk/where";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useAuth } from "@/components/auth/auth-provider";
import { useDeskIdentity } from "@/lib/desk/identity";
import { Ctx, useDesk, type DeskCtx, type ViewItem } from "./desk-context";
import { TaskFile, type Tab } from "./task-file";
import { Ring, WeekPanel, WeekRail, WeekTimeline } from "./week-panel";
import { WeekOverview } from "./week-overview";
import { KnowledgeCheck, TestDock, liveStored, storeLive } from "./knowledge-check";
import { KC_HASH } from "@/lib/desk/kc";
import { Toolbar } from "./toolbar";
import { DashStrip } from "./dash-strip";
import { StepResult } from "./step-change";
import { EFFECTS } from "@/lib/desk/dash-effects";
import { Viewer } from "./viewer";
import { DeskIntro } from "./desk-intro";
import { ToolModal, ToolWindow } from "./tool-modal";
import { press } from "./ui";
import { thenOf } from "./how-to";
import { ATTEST } from "@/lib/desk/forms";
import { fmtDay, loadDesk, startOf, weekOpen, type Desk } from "@/lib/desk/model";
import { calendarWeek, nextTask, weekReached } from "@/lib/desk-plan";
import { firstAction } from "@/lib/desk/first-week";
import { CatchUpOffer } from "./catch-up";
import { ResumeCard, Week0, markWeek0, week0Seen } from "./first-week";
import { decisionChecked, stepKey, taskStatus, useDroppedSaves, useProgress, useRefusal, useSaveState, type Progress } from "@/lib/desk/progress";

/** Midnight of the mentee's start date. They may start any day; until they choose, today. */

/** Windows that read the same from any task, kept open when the learner moves to another task. */
const isReference = (key: string) => /^(home|learn|doc|page|dash)\|/.test(key) || key === "policies|Policy Library";

/**
 * A task opened before its turn: the locked slip (docs/FORM_LANGUAGE.md form 13: dashed edge, mute, and its release
 * condition stated on it), with the way to the task that opens it.
 */
function TaskLocked({ task, title, first, between, onOpen }: { task: string; title: string; first: string; /** Other tasks sit between `first` and this one. */ between: boolean; onOpen: (id: string) => void }) {
  return (
    <div data-task-locked={task} className="mx-auto mt-10 w-full max-w-[560px] px-4">
      <div className="rounded-2xl border border-dashed border-[#C9CED8] px-6 py-7 text-center">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#F3F4F7] text-[#6B7280]"><Icon name="lock" size={20} /></span>
        <h1 className="mt-3 text-[16px] font-semibold text-[#3F4757]"><span className="font-mono text-[14px]">{task}</span> is not open yet</h1>
        <p className="mt-1 text-[13.5px] text-[#5B6474] [text-wrap:pretty]">{title}</p>
        <p className="mt-3 text-[14px] leading-[1.5] text-[#3F4757] [text-wrap:pretty]">Tasks open in order. This one opens as soon as you submit <strong className="font-semibold text-[#111827]">{first}</strong>{between ? " and the tasks between" : ""}.</p>
        <button type="button" onClick={() => onOpen(first)} className={`mt-4 h-9 rounded-lg bg-[#4338CA] px-4 text-[13px] font-semibold text-white hover:brightness-110 ${press}`}>Go to {first}</button>
      </div>
    </div>
  );
}

/** "#T5.1-4" → { task: "T5.1", step: 4 }. */
function parseHash(desk: Desk): { task: string; step: number } | null {
  const m = location.hash.slice(1).match(/^([FT]\d+\.\d+)(?:-(\d+))?$/);
  return m && desk.tasks[m[1]] ? { task: m[1], step: Number(m[2] ?? 0) } : null;
}

export function DeskApp() {
  const { user } = useAuth();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Read here, alongside the desk's content, so the wait for saved work is the longer of the two and not the sum.
  const { status, retry } = useProgress(user?.email ?? "");

  // In the learner's names: reloaded if their identity arrives after the copy of /me the tab painted from.
  const who = useDeskIdentity();
  useEffect(() => {
    loadDesk().then(setDesk, (e: Error) => setError(e.message));
  }, [who]);

  if (error)
    return (
      <div className="grid h-desk place-items-center bg-[#FAFAF7] px-4 text-center">
        <div className="grid gap-2">
          <p className="text-[14px] font-medium text-slate-800">Your desk did not load.</p>
          <p className="text-[13px] text-slate-500">{error}. Check your connection, then reload the page.</p>
        </div>
      </div>
    );
  // Never an empty desk over real work: without the saved copy, nothing here can be changed or saved.
  if (status === "failed")
    return (
      <div className="grid h-desk place-items-center bg-[#FAFAF7] px-4 text-center">
        <div className="grid justify-items-center gap-2">
          <p className="text-[14px] font-medium text-slate-800">Your saved work did not load.</p>
          <p className="text-[13px] text-slate-500">It is safe on the server. Check your connection, then try again.</p>
          <button type="button" onClick={retry} className="mt-1 rounded-md bg-[#111827] px-3 py-1.5 text-[13px] font-medium text-white">
            Try again
          </button>
        </div>
      </div>
    );
  if (!desk || !user) return <DeskSkeleton />;
  return (
    <MotionConfig reducedMotion="user">
      {/* The shell shows at once, locked; the desk mounts afresh on the saved work, as its starting task depends on it. */}
      <DeskLoaded key={`${user.startDate ?? ""}|${status}`} desk={desk} who={user.email} startIso={user.startDate} accessEnd={user.accessExpiresOn} preview={ALL_WEEKS_OPEN || user.role === "admin" || deskOpenFor(user)} free={deskOpenFor(user)} locked={status === "loading"} />
    </MotionConfig>
  );
}

/** Quiet while saves land; a save that cannot leave must not be invisible, now the browser keeps no copy. */
function SaveNote({ who }: { who: string }) {
  const state = useSaveState(who);
  const { dropped, dismiss } = useDroppedSaves(who);
  const { refusal, dismiss: dismissRefusal } = useRefusal(who);
  // Above any open window: the work is usually in a modal that covers this header.
  // The server refused a completion: the mark was taken back, and this says what to finish first.
  if (refusal)
    return createPortal(
      <div role="alert" data-save="refused" className="fixed left-1/2 top-2 z-[100] flex max-w-[min(560px,92vw)] -translate-x-1/2 items-start gap-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#78350F] shadow-sm">
        <p>{refusal}</p>
        <button type="button" onClick={dismissRefusal} className="shrink-0 font-semibold underline">OK</button>
      </div>,
      document.body,
    );
  if (dropped.length)
    return createPortal(
      <div role="alert" data-save="dropped" className="fixed left-1/2 top-2 z-[100] flex max-w-[min(560px,92vw)] -translate-x-1/2 items-start gap-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#78350F] shadow-sm">
        <p>
          {dropped.length === 1 ? "One entry" : `${dropped.length} entries`} could not be saved and {dropped.length === 1 ? "was" : "were"} set aside ({dropped.map((d) => d.replace("\0", " · ").slice(0, 48)).join("; ")}). The rest of your work is saved. If you pasted text, try typing it again.
        </p>
        <button type="button" onClick={dismiss} className="shrink-0 font-semibold underline">OK</button>
      </div>,
      document.body,
    );
  if (state === "unsaved")
    return createPortal(
      <span role="alert" data-save={state} className="pointer-events-none fixed left-1/2 top-2 z-[100] -translate-x-1/2 whitespace-nowrap rounded-md border border-[#DDE1E8] bg-white px-2.5 py-1 text-[12px] font-medium text-[#B42318] shadow-sm">
        Not saved yet. Retrying, keep this tab open.
      </span>,
      document.body,
    );
  return (
    <span role="status" data-save={state} className="text-[11.5px] font-normal text-[#5B6474]">
      {state === "saved" ? "Saved" : "Saving…"}
    </span>
  );
}

/** Shaped like the desk, so nothing jumps when the content lands. */
function DeskSkeleton() {
  const bar = "animate-pulse rounded-md bg-slate-200/70";
  return (
    <div className="flex h-desk flex-col bg-[#FAFAF7]" aria-busy="true" aria-label="Opening your desk">
      <div className="flex h-14 items-center gap-4 border-b border-slate-200 bg-white px-4">
        <div className={`h-7 w-28 ${bar}`} />
        <div className={`mx-auto h-8 w-[420px] max-w-[50vw] ${bar}`} />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[76px] border-r border-slate-200 bg-white md:block" />
        <div className="mx-auto mt-6 grid w-full max-w-[1000px] content-start gap-4 px-6">
          <div className={`h-48 ${bar}`} />
          <div className={`h-10 w-2/3 ${bar}`} />
          <div className={`h-24 ${bar}`} />
          <div className={`h-24 ${bar}`} />
        </div>
      </div>
      <div className="h-14 border-t border-slate-200 bg-white" />
    </div>
  );
}

function DeskLoaded({ desk, who, startIso, accessEnd, preview, free, locked }: { desk: Desk; who: string; /** The desk's order is lifted for this account (GET /me deskOpen). */ free: boolean; startIso: string | null; /** The last day of access (ISO), which a moved start date never changes. */ accessEnd: string | null; /** Admins see every week open, to test the programme ahead of the calendar. */ preview?: boolean; /** Saved work has not arrived: the shell shows, and nothing can be touched. */ locked: boolean }) {
  const { progress, update, complete: mark } = useProgress(who);
  // A step that changes a dashboard shows its before and after as it is marked complete, without being asked (owner, 30 Dec 2026).
  const [result, setResult] = useState<string | null>(null);
  const complete: typeof mark = (kind, key) => { mark(kind, key); if (kind === "step" && EFFECTS[key]) setResult(key); };
  const closeResult = useCallback(() => setResult(null), []);
  const start = useMemo(() => startOf(startIso), [startIso]);
  // Where the learner is, by their own order, not the calendar's (UX101 W1): the desk opens on their next unfinished
  // task. A learner in calendar week 8 who has handed in only F1.1 lands on F1.2, not on week 8's incident work.
  const upNext = nextTask(desk, progress) ?? desk.order[desk.order.length - 1];
  const begun = Object.keys(progress.done).length > 0 || Object.keys(progress.submitted).length > 0;
  const isOpen = useCallback((w: number) => preview || weekOpen(w, start) || weekReached(desk, progress, w), [start, preview, desk, progress]);

  // A #T… link is read here, at first render, not only in the effect below: the desk mounts twice on a reload (locked,
  // then on the saved work), and starting each mount on the week overview and swapping to the task a frame later left a
  // reloaded /app/desk#F1.3 on the overview (tester, 4 Nov).
  const [linked] = useState(() => parseHash(desk));
  const [taskId, setTaskId] = useState<string>(
    () => linked?.task ?? upNext,
  );
  const [focus, setFocus] = useState(linked?.step || 1);
  // Week 0 (UX101 W10): the ungraded warm-up, first for a learner with no work who has not skipped it; #W0 reopens it.
  // It is not a week: the header still says Week 1, and no date moves.
  const [orient, setOrient] = useState(() => location.hash === "#W0" || (!linked && !begun && !week0Seen(who)));
  const leaveOrient = useCallback((v: "skipped" | "done" = "skipped") => { setOrient((o) => (o ? (queueMicrotask(() => markWeek0(who, v)), false) : o)); }, [who]); // after render: the record's update re-renders its readers
  // "Pick up where you left off": a returning learner's first view, until they go anywhere or close it.
  const [resume, setResume] = useState(() => begun && !linked);
  const [tab, setTab] = useState<Tab>("how");
  // A week's overview, when one is open instead of a task.
  // Arriving opens the next unfinished task. Before any work is done it opens that task's week overview instead (the
  // first-visit guide starts there); a #T… link replaces either with its task.
  const [weekView, setWeekView] = useState<number | null>(linked || begun ? null : desk.tasks[upNext].week);
  // A knowledge check or exam open as the screen (#KC-01, #FGE, #FEX): read at first render too, so a reload stays on it.
  const [testView, setTestView] = useState<string | null>(() => location.hash.match(KC_HASH)?.[1] ?? null);
  const [viewing, setViewing] = useState<ViewItem | null>(null);
  // The platform tool open in the modal ("evidence|Audit Requests (PBC)").
  const [toolKey, setToolKey] = useState<string | null>(null);
  // Opened from a finished step's View: read-only.
  const [viewOnly, setViewOnly] = useState(false);
  // Tools open for reading, as floating windows; the last is on top.
  const [windows, setWindows] = useState<string[]>([]);
  // Moving to another task closes the windows that belong to a task: a register, a task's own screen, a Tech Lab. They
  // render against the task in hand, so left open they silently showed the next task's content under the old title. The
  // reference shelf stays open on purpose: Home, Learn & Grow (Rule tables, Reference pages), the Policy Library and its
  // documents read the same from any task.
  // The step's modal goes too: a task reached by a #T… link or the back button while it was up kept the old task's
  // tool open over the new task, its window beside it (tester, 5 Nov: T4.1's Review & Redline over T8.1). Nothing is
  // restored from storage: windows and the modal live only in this state.
  const [windowsFor, setWindowsFor] = useState(taskId);
  if (windowsFor !== taskId) {
    setWindowsFor(taskId);
    setWindows((w) => w.filter(isReference));
    setToolKey(null);
    setViewOnly(false);
  }
  // The week panel folds to a rail. It opens every time you arrive on the desk, and folds itself
  // when you pick a task from it, so the work gets the room.
  const [panelOpen, setPanel] = useState(true);

  const openTask = useCallback((id: string, step?: number, t: Tab = "how") => {
    leaveOrient();
    setResume(false);
    setTaskId(id);
    setFocus(step ?? 1);
    setTab(t);
    setViewing(null);
    setWeekView(null);
    setTestView(null);
    history.replaceState(null, "", `#${id}${step ? `-${step}` : ""}`);
  }, [leaveOrient]);

  // Deep links: #T5.1 opens a task, #T5.1-4 its fourth activity.
  useEffect(() => {
    const go = () => {
      const kc = location.hash.match(KC_HASH);
      if (kc) {
        setTestView(kc[1]);
        setViewing(null);
        return;
      }
      setTestView(null);
      if (location.hash === "#W0") return setOrient(true);
      const wk = location.hash.match(/^#W(\d{1,2})$/);
      if (wk && desk.weeks[Number(wk[1]) - 1]) {
        setWeekView(Number(wk[1]));
        return;
      }
      const h = parseHash(desk);
      if (!h) return;
      setWeekView(null);
      setTaskId(h.task);
      setFocus(h.step || 1);
      setTab("how");
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [desk]);


  // The step in hand: the open one, or — with every row closed — the next one still to do, so the
  // tool that step is done in stays unlocked in the toolbar either way.
  const nextUp = desk.tasks[taskId].steps.find((x) => !progress.done[stepKey(taskId, x.n)])?.n ?? 0;
  // The desk's order: a task waits for the tasks before it, a step for the steps before it (lib/desk/locks.ts).
  const taskLock = useCallback((id: string) => (free ? null : taskGate(desk, progress, id)), [free, desk, progress]);
  const stepLock = useCallback((id: string, n: number) => (free ? null : stepGate(progress, desk.tasks[id], n)), [free, desk, progress]);
  const lockedBy = taskLock(taskId);
  // A step reached before its turn (a #T5.1-4 link, the key results list) is not opened: the list shows instead.
  const shown = focus && stepLock(taskId, focus) ? 0 : focus;
  const here = weekView || testView || lockedBy ? null : shown || nextUp ? { task: taskId, n: shown || nextUp } : null;
  // Work in a modal, reading in windows: the step in hand opens its tool as the modal while it is
  // still to do (or when asked to change it); anything else — a finished step's tool, a tool opened
  // for a look mid-step — opens as a floating, resizable window beside the work.
  // "view": a finished step's View — its own window with the learner's work in it, read-only.
  const openTool = (key: string, mode?: "work" | "view") => {
    const step = here ? desk.tasks[here.task].steps[here.n - 1] : undefined;
    const t = here ? desk.tasks[here.task] : undefined;
    // A decision is answered in its row first (Check my answer); until then its tool opens only to read.
    // A question with no part 2 (F1.2 step 5) is answered and completed in its row: its tool is only read, never
    // the step's modal, which would run the row's guide a second time over the first.
    if (mode === "view" && step?.key === key) {
      setViewOnly(true);
      return setToolKey(key);
    }
    const working = !!step && !!t && step.key === key && isOpen(t.week) && !progress.submitted[t.id] && (mode === "work" || !progress.done[stepKey(t.id, step.n)])
      && (step.kind !== "pick" || (decisionChecked(progress, t.id, step.n) && (!!thenOf(step) || !!ATTEST[t.id]?.[step.n])));
    // The step's own tool, already open as the modal (Onboarding record over My Organisation, say):
    // asking for it again from the toolbar opens its screen beside the work instead.
    if (working && toolKey !== key) {
      setViewOnly(false);
      return setToolKey(key);
    }
    // One dashboard window: another one asked for while it is open takes its place, where it stands.
    if (key.startsWith("dash|"))
      return setWindows((w) => (w.some((x) => x.startsWith("dash|")) ? w.map((x) => (x.startsWith("dash|") ? key : x)) : [...w, key]));
    // A document opened from Policies › Policy Library takes the library's place: the list has done
    // its job, and left open it covered the step's own panel. It is one click away on the toolbar.
    setWindows((w) => [...w.filter((x) => x !== key && !(key.startsWith("doc|") && x === "policies|Policy Library") && !(key.startsWith("page|") && x === "learn|Reference pages")), key]);
  };
  // A tool asked for through the viewer opens like any other; references still open in the sheet.
  const view = (item: ViewItem) => (item.kind === "tool" ? openTool(item.id) : setViewing(item));
  const closeTool = (key: string) => setWindows((w) => w.filter((x) => x !== key));
  // The AI mentor's sources open here, as the desk's own links do (lib/desk/mentor-help.ts sourceTarget). The latest
  // openers are read through a ref, so the panel always reaches this render's.
  const openers = useRef({ view, openTool, openTask });
  useEffect(() => { openers.current = { view, openTool, openTask }; });
  useEffect(() => {
    setDeskOpener((t) => {
      const o = openers.current;
      if (t.kind === "view") o.view(t.item);
      else if (t.kind === "tool") o.openTool(t.key);
      else if (t.kind === "task") o.openTask(t.task, t.step);
    });
    return () => setDeskOpener(null);
  }, []);
  // The check in progress: its questions stay in the dock while the learner moves about the desk (owner, 12 Nov 2026:
  // "when I start the test and go back to my tasks it shows the start button again").
  const [liveTest, setLiveTest] = useState<string | null>(liveStored);
  const [testFolded, setTestFolded] = useState(false);
  // The week panel folds to its rail so the desk column keeps its width (and the whole toolbar) beside the test.
  const openTest = (id: string) => { setLiveTest(id); storeLive(id); setTestFolded(false); setPanel(false); };
  const endTest = useCallback(() => { setLiveTest(null); storeLive(null); }, []);
  const docked = !!liveTest && !testFolded;
  const ctx: DeskCtx = { desk, progress, update, complete, start, isOpen, openTask, view, here, openTool, closeTool, free, taskLock, stepLock, liveTest, openTest, endTest };
  // A week opens on its overview; its first task still to submit becomes the task in hand.
  const openWeek = (n: number) => {
    leaveOrient();
    setResume(false);
    setTaskId(desk.order.find((x) => desk.tasks[x].week === n && !progress.submitted[x]) ?? desk.order.find((x) => desk.tasks[x].week === n)!);
    setWeekView(n);
    setTestView(null);
    setViewing(null);
    history.replaceState(null, "", `#W${n}`);
  };
  const testWeek = testView ? desk.weeks.find((w) => w.kc?.split(" ")[0] === testView)?.n : undefined;
  const week = testWeek ?? weekView ?? desk.tasks[taskId].week;

  const task = desk.tasks[taskId];

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex h-desk">
      {/* With the test docked, this column is the containing block of the desk's own overlays (the step modal, the
          reference sheet): they cover the desk, never the test beside it. */}
      <div className={`relative min-w-0 flex-1 ${docked ? "lg:[transform:translateZ(0)]" : ""}`}>
      <div className="flex h-desk flex-col bg-[#F7F8FA] text-[#111827]" inert={locked} aria-busy={locked}>
        {/* The desk's header band: what this is, then the twelve weeks as cells. */}
        <header className="flex h-[52px] shrink-0 items-stretch border-b border-[#DDE1E8] bg-[#F7F8FA] max-md:h-auto max-md:flex-col">
          <div className="flex shrink-0 flex-col justify-center border-r border-[#DDE1E8] bg-white px-4 max-md:border-b max-md:border-r-0 max-md:py-2 lg:w-[340px]">
            <p className="flex items-baseline justify-between gap-2 text-[14px] font-bold leading-tight text-[#111827]">
              Working Desk {locked ? <span className="text-[11.5px] font-normal text-[#5B6474]">Opening your work…</span> : <SaveNote who={who} />}
            </p>
            <p className="truncate text-[12px] text-[#5B6474] tabular-nums">
              {/* The week of what is open, then the task; the calendar's week apart, and only when it differs. */}
              <span data-desk-week>{orient && !testView ? "GRC 101 · Week 0 · orientation" : `GRC 101 · Week ${week}${weekView || testView ? "" : ` · ${task.id}`}`}</span>
              {(() => {
                const cal = calendarWeek(start);
                if (orient && !testView) return null;
                const text = cal === 0 ? `starts ${fmtDay(start)}` : cal > desk.weeks.length ? `the ${desk.weeks.length} planned weeks have passed` : cal !== week ? `calendar week ${cal}` : "";
                return text ? <span data-desk-calendar-week title="The week your start date puts today in. It moves nothing: you work in your own order."> · {text}</span> : null;
              })()}
            </p>
          </div>
          <div className="flex min-w-0 flex-1 max-md:h-[48px] max-md:flex-none">
            <WeekTimeline week={week} onWeek={openWeek} fit={docked} />
          </div>
        </header>

        <div className="relative flex min-h-0 flex-1">
          <aside
            aria-label="This week"
            className={`desk-panel hidden shrink-0 border-r border-[#DDE1E8] bg-white transition-[width] duration-200 ease-out lg:block ${
              panelOpen ? "w-[340px]" : "w-[60px] overflow-y-auto"
            }`}
          >
            {panelOpen ? (
              <WeekPanel week={week} taskId={weekView || testView ? null : task.id} overview={weekView !== null} onOverview={() => openWeek(week)} onCollapse={() => setPanel(false)} />
            ) : (
              <WeekRail week={week} taskId={weekView || testView ? null : task.id} overview={weekView !== null} onOverview={() => openWeek(week)} onExpand={() => setPanel(true)} />
            )}
          </aside>
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="border-b border-[#DDE1E8] bg-white px-3 py-2 lg:hidden">
              <TaskPills week={week} taskId={weekView || testView ? "" : task.id} desk={desk} progress={progress} openTask={openTask} />
            </div>
            {/* Above the scrolling sheet, so a step scrolled into view never hides it. */}
            {!locked && <AccessBanner desk />}
            {!locked && !testView && <MentorSessionNotice />}
            {!locked && !testView && !orient && <CatchUpOffer accessEnd={accessEnd} />}
            {!locked && !testView && !orient && resume && !weekView && (
              <ResumeCard onGo={() => { const a = firstAction(desk, progress); if (a) openTask(a.task.id, a.n); }} onClose={() => setResume(false)} />
            )}
            <main className="desk-panel min-h-0 min-w-0 flex-1 overflow-y-auto bg-white pb-28 max-sm:pb-52">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  // @container: the task file's step bar bleeds to the column's width (see StepBar).
                  className="@container"
                  key={testView ?? (weekView ? `W${weekView}` : task.id)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                >
                  {locked ? (
                    <div className="mx-auto mt-6 grid w-full max-w-[1000px] content-start gap-4 px-6">
                      {["h-48", "h-10 w-2/3", "h-24", "h-24"].map((h, i) => (
                        <div key={i} className={`${h} animate-pulse rounded-md bg-slate-200/70`} />
                      ))}
                    </div>
                  ) : testView ? (
                    <KnowledgeCheck id={testView} />
                  ) : null}
                  {locked || testView ? null : orient ? (
                    <Week0 onSkip={() => { leaveOrient("skipped"); history.replaceState(null, "", `#W${desk.tasks[upNext].week}`); setWeekView(desk.tasks[upNext].week); }} onDone={() => { leaveOrient("done"); openTask(upNext, firstAction(desk, progress)?.n); }} />
                  ) : weekView ? (
                    <WeekOverview week={weekView} />
                  ) : (
                    lockedBy ? (
                      <TaskLocked task={task.id} title={task.title} first={lockedBy} between={desk.order.indexOf(task.id) - desk.order.indexOf(lockedBy) > 1} onOpen={openTask} />
                    ) : (
                      <TaskFile task={task} focus={shown} onFocus={(n) => (n && stepLock(taskId, n) ? undefined : setFocus(n))} tab={tab} setTab={setTab} />
                    )
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
            <Toolbar />
            <DashStrip open={windows.find((k) => k.startsWith("dash|"))?.slice(5) ?? null} />
          </div>
        </div>

      </div>
      {/* One after the other, never stacked (UX101 review C): while Week 0 is the screen the tour does not start by itself
          (its own "Start the tour" button still runs it); it starts once Week 0 is skipped or finished. */}
      <DeskIntro who={who} ready={!locked && !orient} />
      <Viewer item={viewing} onClose={() => setViewing(null)} />
      <ToolModal
        toolKey={toolKey}
        viewOnly={viewOnly}
        onClose={() => {
          // The modal's own screen, opened beside it from the toolbar, closes with it.
          setWindows((w) => w.filter((x) => x !== toolKey));
          setToolKey(null);
          setViewOnly(false);
        }}
      />
      <AnimatePresence>
        {windows.map((k, i) => (
          <ToolWindow key={k.startsWith("dash|") ? "dash" : k} toolKey={k} index={i} beside={!!toolKey} plain={k === toolKey} onClose={() => setWindows((w) => w.filter((x) => x !== k))} />
        ))}
      </AnimatePresence>
      </div>
      {result && <StepResult key={result} step={result} onClose={closeResult} />}
      {liveTest && !locked && <TestDock key={liveTest} id={liveTest} folded={testFolded} onFold={setTestFolded} />}
      </div>
    </Ctx.Provider>
  );
}

/** The chosen week's tasks, each with its own progress ring, so the week reads at a glance. */
function TaskPills({ week, taskId, desk, progress, openTask }: { week: number; taskId: string; desk: Desk; progress: Progress; openTask: (id: string) => void }) {
  const tasks = desk.order.map((id) => desk.tasks[id]).filter((t) => t.week === week);
  const { taskLock } = useDesk();
  return (
    <nav aria-label={`Week ${week} tasks`} className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
      {tasks.map((t) => {
        const here = t.id === taskId;
        const st = taskStatus(progress, t);
        const done = t.steps.filter((x) => progress.done[stepKey(t.id, x.n)]).length;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => openTask(t.id)}
            aria-current={here ? "page" : undefined}
            title={`${t.id} ${t.title}`}
            className={`relative flex h-8 min-w-0 flex-1 basis-0 items-center gap-2 rounded-lg px-2.5 text-left max-sm:flex-none max-sm:basis-auto ${press} ${here ? "" : "hover:bg-slate-100"}`}
          >
            {here && <motion.span layoutId="task-active" className="absolute inset-0 rounded-lg bg-indigo-50 ring-1 ring-indigo-200" transition={{ type: "spring", duration: 0.3, bounce: 0.12 }} />}
            <span className="relative"><Ring value={done / t.steps.length} done={st === "submitted"} /></span>
            <span className={`relative flex shrink-0 items-center gap-1 font-mono text-[11.5px] ${here ? "text-indigo-700" : "text-slate-500"}`}>{t.id}{taskLock(t.id) && <Icon name="lock" size={10} strokeWidth={2.5} aria-label="not open yet" />}</span>
            <span className={`relative min-w-0 truncate text-[12.5px] max-sm:hidden ${here ? "font-semibold text-slate-900" : "text-slate-700"}`}>{t.title}</span>
            {t.li.length > 0 && <span title={`Includes Lead Implementer extension ${t.li.join(", ")}`} className="relative shrink-0 rounded-[3px] border border-[#C7CBF5] bg-[#EEF0FF] px-[5px] py-px font-mono text-[10px] font-semibold text-[#3730A3]">LI</span>}
          </button>
        );
      })}
    </nav>
  );
}
