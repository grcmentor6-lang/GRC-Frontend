"use client";

import { StepReadFirst } from "./read-first";
import { GlossaryPage } from "./glossary-page";
import { Week0 } from "./first-week";
import { Fragment, createContext, useContext, useEffect, useRef, useState } from "react";
import { KcChip, openKc } from "./knowledge-check";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { Icon } from "@/components/ui/icon";
import { useDesk } from "./desk-context";
import { DecisionSummary, LI_TAG, PartHead, Work, thenLabel, thenOf } from "./how-to";
import { BriefProgress, BriefWork, CopyWork, GridProgress, GridWork, LogWork, RegisterProgress, RegisterWork, LadderWork, RmfFile, RmfProgress, RuleHelper, StudyWork, SubmitWork, TreeWork, ChecklistWork, ReportWork, SplitWork, CompareWork, ConsistencyWork } from "./work-kinds";
import { DECIDE_FROM, LADDER, STUDY, briefOf, deliverableFor, handedIn, regOf, rowDocs, stepSources } from "@/lib/desk/registers";
import { docSections } from "@/lib/desk/step-sources";
import { gridKey, lockedWhy, stepAnswered } from "@/lib/desk/work";
import { Inbox, MessageNotice } from "./chat";
import { LISTS_STANDARDS, ToolScreen } from "./viewer";
import { Marked, NoteList, PathChip, StepInstruction } from "./step-text";
import { FloatWindow } from "./float-window";
import { DashReadWork, DashWindow } from "./dashboards";
import { StepDashButton } from "./dash-strip";
import { DASHES, asksOf, dashOpen } from "@/lib/desk/dash";
import { PreparedFor } from "./prepared-for";
import { TableView } from "./ui";
import { DocCitation } from "./doc-text";
import { DOC_TEXT } from "@/lib/desk/docs";
import { OrgDetails, type OrgFull } from "./org-drawer";
import { ORG_TONE, orgCss, OrgMark, OrgName } from "@/lib/desk/org-tone";
import { dmy, dueDate, fmtDay, rmfTable, screenOf, testDue, workKind, type Desk, type Step, type Task } from "@/lib/desk/model";
import { RMF, folders, submitCodes } from "@/lib/desk/forms";
import { decisionChecked, stepKey, type Progress } from "@/lib/desk/progress";
import { appZoom } from "@/lib/zoom";
import { useAuth } from "@/components/auth/auth-provider";
import { GuidedTour, markTourSeen, useTourOnce } from "@/components/app/guided-tour";
import { autoGuide, guideFor } from "./step-guides";
import { LabWindow } from "./lab-console";
import { PhyPlan } from "./phy-plan";
import { allCaptures, labOf } from "@/lib/desk/labs";
import { helpEntries } from "@/lib/programme";

/**
 * The step being worked, as a centred modal: the tool's screen on the left, the step's work on the
 * right. The toolbar stays above it (see Toolbar's z-index), so the mentee can open any other tool
 * mid-step; those open as floating windows, never as a second modal. Completing walks on to the next
 * step, staying in the tool when the next step is done here too.
 */
/** Opened from a finished step's View: the learner's own work, shown as they left it and read-only (owner, 5 Nov 2026). */
const ViewOnly = createContext(false);

export function ToolModal({ toolKey, onClose, viewOnly = false }: { toolKey: string | null; onClose: () => void; viewOnly?: boolean }) {
  useEffect(() => {
    if (!toolKey) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[aria-label^="Guide:"], .float-win, [data-guide-menu], [data-ref-sheet]') && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toolKey, onClose]);

  return (
    <ViewOnly.Provider value={viewOnly}>
      <AnimatePresence>{toolKey && <Dialog key="tool" toolKey={toolKey} onClose={onClose} />}</AnimatePresence>
    </ViewOnly.Provider>
  );
}

/** Section numbers in reading order: "2" before "2.1" before "3" before "10". */
const bySec = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });
/** "Section 2", but an annex by its own name ("Annex B", F1.3 step 4), as doc-text.tsx heads it. */
const secName = (x: string) => (/^\d/.test(x) ? `Section ${x}` : x);

/** The bar over a step's work that says where its values are read: one sentence, amber, the places as chips. */
const READ_BAR = "flex shrink-0 items-start gap-2.5 border-b border-[#F5E3B0] bg-[#FFFAEB] px-4 py-3 text-[13.5px] leading-relaxed text-[#78350F] sm:px-5";
/** A document and its sections, named in the read-from bar: grey, since it is read, not opened from here. */
const DocTag = ({ children }: { children: string }) => (
  <span className="whitespace-nowrap rounded-[5px] border border-[#E0E3EA] bg-white px-[7px] py-px text-[12.5px] font-semibold text-[#4B5563]">{children}</span>
);

/** A tool opened for reading: a floating, resizable window with just its screen. */
/** A document from Policies › Policy Library, in its own window: the text where the platform has it
 *  (the sections the step in hand cites marked), its headings otherwise. */
function DocWindow({ id, index, onClose, beside }: { id: string; index: number; onClose: () => void; beside?: boolean }) {
  const { desk, here } = useDesk();
  const step = here ? desk.tasks[here.task].steps[here.n - 1] : undefined;
  const task = here ? desk.tasks[here.task] : undefined;
  // The sections the step cites, and those its source list names (UX101 W4: lib/desk/step-sources.ts).
  const cites = [...(task && step ? docSections(task, step.n, id) : [])].sort(bySec);
  const lib = desk.library.docs.find(([code]) => code === id);
  const place = useBeside(index);
  return (
    <FloatWindow
      title={`${id}${lib ? ` · ${lib[1]}` : ""}`}
      eyebrow="Policies › Policy Library"
      leading={<span className="grid h-7 w-7 place-items-center rounded bg-[#92400E] text-white"><Icon name="book" size={14} /></span>}
      onClose={onClose}
      index={index}
      width={beside ? place.width : 720}
      left={beside ? place.left : undefined}
      fit={beside}
      bar={DOC_TEXT.has(id) && cites.length > 0 && (
        // The sections this step reads, one click each: a cited section can sit below long tables, and
        // nothing else tells the learner it is further down. Sits above the scrolling text (FloatWindow's bar).
        <nav data-guide="doc-jump" aria-label="Sections this step reads" className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[#E9ECF1] bg-white px-4 py-2 text-[12.5px] text-[#5B6474]">
          <span>This step reads</span>
          {cites.map((c) => (
            <button
              key={c}
              type="button"
              onClick={(e) => {
                const sec = e.currentTarget.closest("section")?.querySelector<HTMLElement>(`[data-sec="${c}"]`);
                if (!sec) return;
                sec.scrollIntoView({ block: "start", behavior: "smooth" });
              }}
              className="focus-ring rounded border border-[#C7CBF5] bg-[#F7F8FF] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] active:scale-[0.97]"
            >
              {secName(c)}
            </button>
          ))}
        </nav>
      )}
    >
      <div className="px-4 py-3">
        {DOC_TEXT.has(id) ? (
          <DocCitation id={id} cites={cites} spot={task && step ? regOf(task.id, step.n)?.spot?.[step.n] : undefined} />
        ) : (
          <ol className="grid gap-1 text-[13px] text-slate-700">
            {(lib?.[2] ?? []).map(([n, h]) => <li key={n}><span className="inline-block w-12 text-slate-400 tabular-nums">Section {n}</span>{h}</li>)}
          </ol>
        )}
      </div>
    </FloatWindow>
  );
}

type ToolWindowProps = { toolKey: string; index: number; onClose: () => void; beside?: boolean; plain?: boolean };
/** A window opened from the toolbar: a document from the Policy Library ("doc|SITL-ADD-16"), or a tool's screen. */
export function ToolWindow(props: ToolWindowProps) {
  const lab = labOf(props.toolKey);
  if (lab) return <LabWindow lab={lab} index={props.index} onClose={props.onClose} />;
  if (props.toolKey.startsWith("page|")) return <PageWindow id={props.toolKey.slice(5)} index={props.index} onClose={props.onClose} beside={props.beside} />;
  if (props.toolKey.startsWith("dash|")) return <DashWindow id={props.toolKey.slice(5)} index={props.index} onClose={props.onClose} beside={props.beside} />;
  return props.toolKey.startsWith("doc|") ? <DocWindow id={props.toolKey.slice(4)} index={props.index} onClose={props.onClose} beside={props.beside} /> : <ScreenWindow {...props} />;
}

/** A reference page from Learn › Reference pages, in its own window, as the pack's sheet has it. */
function PageWindow({ id, index, onClose, beside }: { id: string; index: number; onClose: () => void; beside?: boolean }) {
  const { desk } = useDesk();
  const place = useBeside(index);
  const t = desk.pages[id];
  return (
    <FloatWindow
      title={id}
      eyebrow="Learn › Reference pages"
      leading={<span className="grid h-7 w-7 place-items-center rounded bg-[#111827] text-white"><Icon name="table" size={14} /></span>}
      onClose={onClose}
      index={index}
      width={beside ? place.width : 760}
      left={beside ? place.left : undefined}
    >
      <div className="bg-white">{t && (t as { note?: string }).note && <NoteList text={(t as { note?: string }).note!} guide="page-note" quiet className="border-b border-[#E9ECF1] px-3.5 py-2" />}{t ? <TableView t={t} /> : <p className="p-4 text-[13.5px] text-[#5B6474]">This page is not in this release.</p>}</div>
    </FloatWindow>
  );
}

function ScreenWindow({ toolKey, index, onClose, beside, plain }: {
  toolKey: string;
  index: number;
  onClose: () => void;
  /** Opened while a step's modal is up: narrower, and placed beside the work rather than over it. */
  beside?: boolean;
  /** The modal's own tool, opened as its source screen: show the screen, not the step's work. */
  plain?: boolean;
}) {
  const { desk, progress, here, openTool, frozen } = useDesk();
  // A register this task has started is shown with the mentee's entries, read-only.
  const mine = here && progress.grids?.[gridKey(here.task, toolKey)] ? here.task : null;
  // The step in hand works on the task's register or brief: the window shows that, as filled.
  const step = here ? desk.tasks[here.task].steps[here.n - 1] : undefined;
  // Not on a hand-in step: its tool (Home › My Tasks) is a screen of its own, opened from the toolbar. Nor on a decision
  // not yet checked: its part 2 can record the answer by itself (T5.1 step 10: year 2 of the cycle), which would give
  // the question away; the screen is shown instead.
  // Nor where the task has its own data on this screen (T6.2's disable logs on Terminated User Check): opened from the
  // toolbar, the screen is what the learner reads; the register is worked in the step's modal.
  // Nor on a question-only step (no part 2) whose screen is not the task's own (F1.2 step 5: Learn & Grow › Glossary):
  // the screen is what the question is read from, and the step's work is not done there.
  const sec = toolKey.split("|")[0];
  const mock = screenOf(desk, toolKey, here?.task);
  const own = !!step && (step.kind !== "pick" || !!thenOf(step) || ownView(desk.tasks[here!.task], mock?.tool));
  const deliverable = here && step?.key === toolKey && !plain && own && !desk.tp[`${toolKey}#${here.task}`] && regOf(here.task, here.n)?.handIn?.step !== here.n && (step.kind !== "pick" || decisionChecked(progress, here.task, here.n)) ? deliverableFor(desk.tasks[here.task], here.n) : null;
  const place = useBeside(index);
  // The way to the dashboard drawn from this tool's tables, once it is open; it also opens from the header.
  const dash = DASHES[toolKey] && dashOpen(progress, DASHES[toolKey]) ? DASHES[toolKey] : undefined;
  const wide = ((mock?.pl as { h?: unknown[] } | undefined)?.h?.length ?? 0) > 6 || !!deliverable;
  return (
    <FloatWindow
      title={deliverable && here && ownView(desk.tasks[here.task], mock?.tool) ? desk.tasks[here.task].panel.tool : (mock?.tool ?? toolKey.replace("|", " › "))}
      eyebrow={`${desk.sections[sec]?.t ?? sec}${toolKey === "policies|Policy Library" ? ` · ${libraryDocs(desk).length} documents` : deliverable && here && ownView(desk.tasks[here.task], mock?.tool) ? ` · ${desk.tasks[here.task].panel.stamp}` : mock?.stamp ? ` · ${mock.stamp}` : ""}`}
      leading={<span className="grid h-7 w-7 place-items-center rounded bg-[#111827] text-white"><Icon name="grid" size={14} /></span>}
      onClose={onClose}
      index={index}
      width={beside ? place.width : wide ? 980 : 720}
      left={beside ? place.left : undefined}
      bar={dash && (
        <div className="flex shrink-0 justify-end border-b border-[#E9ECF1] bg-white px-3 py-1.5">
          <button type="button" onClick={() => openTool(`dash|${dash.id}`)} className="focus-ring flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-[13px] font-semibold text-[#4338CA] transition-transform duration-150 ease-out hover:bg-[#EEF0FF] active:scale-[0.97]">
            <Icon name={dash.icon} size={14} />{dash.id === "summary" ? "See the management summary" : `See the ${dash.name}`}
          </button>
        </div>
      )}
    >
      <div className={`${frozen ? "mentee-view " : ""}flex min-h-full flex-col bg-[#F7F8FA]`}>
        {(() => {
          // The step's own tool, opened beside its own work (tester, 23 Nov 2026: "we do not know why it opened"): where
          // the step is worked in a table and does not read this screen, the window says so and names what it does read.
          const reg = plain && here && step?.key === toolKey ? regOf(here.task, here.n) : undefined;
          if (!reg || !here || reg.screen?.[here.n] || reg.reads?.[here.n]?.includes(toolKey)) return null;
          const reads = (reg.reads?.[here.n] ?? []).map((k) => `${desk.sections[k.split("|")[0]]?.t ?? k.split("|")[0]} › ${k.split("|")[1]}`);
          return (
            <p data-guide="not-read" className="flex items-start gap-2 border-b border-[#E9ECF1] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#3F4757]">
              <Icon name="info" size={14} className="mt-[3px] shrink-0 text-[#5B6474]" />
              <span>
                <strong className="font-semibold">Step {here.n} does not read this screen.</strong> You opened the tool the step is named after. The step is worked in the table in the main window{reads.length ? <>, and it reads <strong className="font-semibold">{reads.join(" and ")}</strong></> : null}. You can close this window.
              </span>
            </p>
          );
        })()}
        {toolKey === "home|My Organisation" ? <BothOrgs /> : plain ? <Screen toolKey={toolKey} /> : deliverable === "register" ? <RegisterWork task={desk.tasks[here!.task]} readOnly /> : deliverable === "brief" ? <BriefWork task={desk.tasks[here!.task]} readOnly /> : mine ? <GridWork taskId={mine} toolKey={toolKey} readOnly /> : <Screen toolKey={toolKey} />}
        {desk.guard[sec] && <Guard text={desk.guard[sec]} />}
      </div>
    </FloatWindow>
  );
}

/**
 * Where a window opened beside the step's modal starts: in the gap to its left when there is one;
 * otherwise at the right edge, over the instruction panel the mentee has already read, never over the
 * table or page they are filling in. The gap is used down to 320px wide, the window narrowed to fit.
 */
/**
 * The task's own view of a tool (its panel: "Evidence › Evidence Library (EVQ-6)", "2 worked + 6"),
 * where it describes the same tool as the generic screen ("Evidence › Evidence Library (EVP-REPO)").
 */
const ownView = (task: Task | null, tool?: string) => !!task && !!tool && task.panel.tool.split(" (")[0] === tool.split(" (")[0];

function useBeside(index: number) {
  const [place] = useState(() => {
    const m = typeof document === "undefined" ? null : document.querySelector("[data-desk-modal]")?.getBoundingClientRect();
    const off = 12 + index * 28;
    const gap = m ? m.left / appZoom() - off - 12 : Infinity;
    return gap >= 320 ? { left: `${off}px`, width: Math.min(420, gap) } : { left: `calc(100vw / var(--app-zoom) - var(--test-dock, 0px) - ${420 + off}px)`, width: 420 };
  });
  return place;
}

function Guard({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 px-3.5 py-2.5">
      <Icon name="shield" size={13} className="mt-0.5 shrink-0 text-[#6B7280]" />
      <NoteList text={text} quiet className="min-w-0" />
    </div>
  );
}

function Dialog({ toolKey, onClose }: { toolKey: string; onClose: () => void }) {
  const { desk, here } = useDesk();
  const viewOnly = useContext(ViewOnly);
  const sec = toolKey.split("|")[0];
  const mock = screenOf(desk, toolKey, here?.task);
  const section = desk.sections[sec];
  const task = here ? desk.tasks[here.task] : null;
  const s = task && here ? task.steps[here.n - 1] : undefined;
  const s0 = task && here ? task.steps[here.n - 1] : undefined;
  // A task's own view of the tool is titled as the task's panel names it (F2.2: "… (EVQ-6)").
  const title = s0 && deliverableFor(task!, s0.n) && ownView(task, mock?.tool) ? task!.panel.tool : (mock?.tool ?? toolKey.replace("|", " › "));
  const deliverable = task && s ? deliverableFor(task, s.n) : null;
  // While the modal fades out, completing a step has already moved on: opening that step's sources
  // then would leave windows behind and hold the exit open.
  const present = useIsPresent();
  const { rmf, handIn, regHandIn, briefHandIn, regsIn } = stepFiles(task, s);
  const heading = rmf !== null || handIn ? RMF.file : briefHandIn && task && s ? briefOf(task.id, s.n)!.title : regsIn.length > 1 ? [...new Set(regsIn.map((r) => r.title.split(" · ")[0]))].map((c) => `${c} · ${task!.subs.find((x) => x.code === c)?.name ?? ""}`).join(" and ") : regHandIn && task && s ? regOf(task.id, s.n)!.title : title;
  // The task's own view of this tool, where it has one (F2.1: "Risk Register › Asset Register (CLS-6)",
  // "2 worked + 6"): its stamp describes what the modal shows, the tool's generic one does not.
  const stamp = (task && s && regOf(task.id, s.n)?.stamp) || (task && deliverable && ownView(task, mock?.tool) ? task.panel.stamp : mock?.stamp);
  // A walk-through of the step, where one is written: it runs the first time the mentee opens the
  // step where it is an Activity (autoGuide); a Decision's runs from "Show me how".
  const { user } = useAuth();
  const guideKey = task && s ? `${task.id}-${s.n}` : "";
  const guide = guideFor(guideKey, s ?? undefined);
  const [guideAt, setGuideAt] = useState(-1);
  // The toolbar closes its menu when a guide is started by hand: left open, it covered the note the first card lights.
  const startGuide = () => { window.dispatchEvent(new Event("desk:guide-start")); setGuideAt(0); };
  // By itself only when it is not already running: "Show me how" clicked before the delay ran out was sent back to card 1.
  useTourOnce(`grc101.guide.${guideKey}`, user?.email, !!guide && present && !viewOnly && autoGuide(desk, guideKey, true), () => setGuideAt((a) => (a < 0 ? 0 : a)), 700);
  // A guide card that sent the learner to another window (the Inbox, a Tech Lab) ends the walk there; when that
  // window closes, the walk starts again and its cards for jobs already done pass by (T6.1 step 8).
  const [away, setAway] = useState<{ until: string | (() => boolean) } | null>(null);
  useEffect(() => {
    if (!away) return;
    const { until } = away;
    let opened = false;
    const id = window.setInterval(() => {
      if (typeof until === "function") {
        if (until()) {
          setAway(null);
          setGuideAt(0);
        }
      } else if (document.querySelector(until)) opened = true;
      else if (opened) {
        setAway(null);
        setGuideAt(0);
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [away]);

  return (
    <div className="fixed inset-x-0 bottom-0 top-[var(--hdr-h,0px)] z-[60] flex items-start justify-center p-3 pb-[88px] max-sm:p-2 max-sm:pb-[164px] sm:px-6 sm:pb-[92px] sm:pt-3 lg:right-[var(--ask-w,0px)]" role="dialog" aria-modal="true" aria-label={heading}>
      <motion.button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[rgba(17,24,39,0.5)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        data-desk-modal
        className={`relative flex max-h-full w-full max-w-[1320px] flex-col min-[981px]:h-full overflow-hidden rounded-lg border border-[#C9CED8] bg-white shadow-[0_24px_64px_rgba(17,24,39,0.35)]`}
      >
        <header className="flex shrink-0 items-stretch border-b border-[#E3E5EA]">
          <span className="grid w-12 shrink-0 place-items-center bg-[#111827] text-white sm:w-[68px]">
            <Icon name="grid" size={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-[22px] sm:py-4">
            <div className="min-w-0 max-sm:w-full sm:flex-1">
            <p className="truncate text-[12.5px] text-[#6B7280]">
              {(handIn || regHandIn || briefHandIn) && task ? `File${briefHandIn || new Set(regsIn.map((r) => r.title.split(" · ")[0])).size > 1 ? "s" : ""} · ${task.id} · 02_Working` : rmf !== null && task ? `File · ${task.id} · 01_Inputs` : `${section?.t ?? sec}${stamp ? ` · ${stamp}` : ""}`}
            </p>
            {/* A tool's path reads as a breadcrumb: its separators recede, the names carry the line. */}
            <h2 className="mt-[3px] break-words text-[17px] font-bold leading-tight tracking-[-0.015em] text-[#111827] sm:truncate sm:text-[20px]">
              {heading.split(" › ").map((p, i) => <Fragment key={i}>{i > 0 && <span className="font-normal text-[#C4C8D0]"> › </span>}{p}</Fragment>)}
            </h2>
            </div>
            <StepDashButton />
          </div>
          <button type="button" onClick={onClose} aria-label="Close tool" className="grid w-12 shrink-0 place-items-center border-l border-[#E3E5EA] text-[#6B7280] hover:bg-[#F3F4F7] hover:text-[#111827] focus-ring sm:w-16">
            <Icon name="x" size={20} />
          </button>
        </header>

        {/* Side by side (wide), the work and the step scroll apart, so the step's button stays in view however long the
            work is; stacked (narrow), all of it scrolls. */}
        <div className="flex min-h-0 flex-1 flex-col max-[980px]:overflow-y-auto">
        <div className="flex flex-1 flex-wrap min-[981px]:min-h-0 min-[981px]:flex-nowrap min-[981px]:overflow-hidden">
          <div className={`flex min-w-0 flex-[999_1_560px] flex-col ${deliverable === "register" ? "bg-white" : "bg-[#F7F8FA]"} min-[981px]:max-h-full min-[981px]:overflow-y-auto`}>
            <StepMain task={task} s={s} toolKey={toolKey} />
          </div>
          {task && s && <WorkPanel task={task} s={s} toolKey={toolKey} onClose={onClose} onGuide={guide ? startGuide : undefined} />}
          {guide && present && (
            <GuidedTour
              steps={guide}
              step={guideAt}
              onStep={setGuideAt}
              onClose={() => {
                setGuideAt(-1);
                markTourSeen(`grc101.guide.${guideKey}`, user?.email);
              }}
              onAway={(until) => setAway({ until })}
            />
          )}
        </div>
        </div>
        <PreparedFor />
      </motion.div>
    </div>
  );
}

/** What a step's window holds: which file is filled or handed in there. */
function stepFiles(task: Task | null, s: Step | undefined) {
  return {
    // A step that fills Onboarding record works in the file; the screen it copies from (My Organisation,
    // My Tasks, My plan) is the source, open in its own window beside it.
    rmf: s ? rmfTable(s) : null,
    // The step that hands Onboarding record in (F1.1 step 6): the file is what the modal shows, as on the
    // steps that fill it; My Tasks, where the folders are, opens from the toolbar like any screen.
    handIn: !!task && !!s && submitCodes(task, s).includes("ONB-RMF"),
    // A register handed in (F1.2 step 6, FAM-MAP): the file is what the modal shows, as above.
    regHandIn: !!task && !!s && regOf(task.id, s.n)?.handIn?.step === s.n,
    // A brief handed in (F1.3 step 6, CTX-BRIEF with CTX-IP): both files, the brief at A4.
    briefHandIn: !!task && !!s && briefOf(task.id, s.n)?.handIn === s.n,
    // Several registers handed in at once (T4.1 step 6: POL-CUR and POL-GAP): each, one under the other.
    regsIn: task && s ? handedIn(task.id, s.n) : [],
  };
}

/** The left of a step's window: where its values are read, then its file, register, brief or the tool's own screen. */
export function StepMain({ task, s, toolKey }: { task: Task | null; s: Step | undefined; toolKey: string }) {
  const { desk, progress, frozen } = useDesk();
  const viewOnly = useContext(ViewOnly);
  // A mentor reads the step as it was asked, with its own columns and marks, not the file's plain View; nothing saves there.
  const sealed = !frozen && (viewOnly || (!!task && !!progress.submitted[task.id]));
  const sec = toolKey.split("|")[0];
  const section = desk.sections[sec];
  // The documents the step says to copy from, when their text is on the platform. The step opens on
  // its source, beside the work, so the mentee reads the value where it is written.
  // A document that only answers the step's decision (answered in its row) is not read for this part.
  const sources = (task && s ? stepSources(task, s.n, s.refs.docs) : []).filter(([id]) => DOC_TEXT.has(id) && !(task && s && DECIDE_FROM[task.id]?.[s.n]?.some(([x]) => x === id)));
  const deliverable = task && s ? deliverableFor(task, s.n) : null;
  const { rmf, handIn, regHandIn, briefHandIn, regsIn } = stepFiles(task, s);
  return (
    <>
      {rmf !== null && !frozen && (
        // The file is open; the values are on a platform screen the mentee opens from the toolbar.
        <p className={READ_BAR}>
          <Icon name="chevronDown" size={16} className="mt-[3px] shrink-0 text-[#B45309]" />
          <span>
            {/* Named exactly as the toolbar names them, as the toolbar's chip: the section, then the tool. */}
            <strong className="font-semibold">Next:</strong> open <PathChip path={`${section?.t ?? sec} › ${toolKey.split("|")[1]}`} />. It opens beside this file.
          </span>
        </p>
      )}
      {task && s && !viewOnly && regOf(task.id, s.n)?.screen?.[s.n] && (
        // The step reads its own tool's screen, which the register stands in for here (T9.2: Lumen's report). Named
        // with how it opens, never opened for the learner.
        <p data-guide="read-screen" className={READ_BAR}>
          <Icon name="book" size={16} className="mt-[3px] shrink-0 text-[#B45309]" />
          <span>
            <span className="font-semibold">Read from </span>
            {regOf(task.id, s.n)!.screen![s.n]}: pick <PathChip path={`${section?.t ?? sec} › ${toolKey.split("|")[1]}`} /> on the toolbar and it opens in a window beside this table.
          </span>
        </p>
      )}
      {sources.length > 0 && !frozen && (
        // Where to read: named, not opened. The mentee opens it from the toolbar (Policies ›
        // Policy Library, which carries the step's dot), the way the work is done.
        <p data-guide="read-from" className={READ_BAR}>
          <Icon name="book" size={16} className="mt-[3px] shrink-0 text-[#B45309]" />
          <span>
            <span className="font-semibold">Read from </span>
            {sources.map(([id, secs], i) => (
              <Fragment key={id}>
                {i > 0 && " and "}
                <DocTag>{`${id}${secs.length ? ` ${[...secs].sort(bySec).map(secName).join(", ")}` : ""}`}</DocTag>
              </Fragment>
            ))}
            {task && s && regOf(task.id, s.n)?.readFor?.[s.n] ? ` ${regOf(task.id, s.n)!.readFor![s.n]}` : ""}
            : open {sources.length > 1 ? "them" : "it"} from <PathChip path="Policies › Policy Library" />
            {/* The document's "This step reads" bar jumps to each cited section: said in the same sentence, by name. */}
            {(() => {
              const secs = [...new Set(sources.filter(([id]) => DOC_TEXT.has(id)).flatMap(([, x]) => x))].sort(bySec);
              return secs.length > 0 ? (
                <span data-guide="jump-hint">
                  , then click {secs.map(secName).join(secs.length > 2 ? ", " : " or ").replace(/, (?=[^,]*$)/, " or ")} at the top to jump to {secs.length > 1 ? "each" : "it"}
                </span>
              ) : null;
            })()}
            .
            {task && s && regOf(task.id, s.n)?.readHow?.[s.n] && <span data-guide="read-how" className="mt-1 block text-[#78350F]">{regOf(task.id, s.n)!.readHow![s.n]}</span>}
          </span>
        </p>
      )}
      {task && s && briefHandIn ? (
        <>
          <BriefWork task={task} s={s} readOnly handIn />
          {regOf(task.id, s.n) && <RegisterWork task={task} s={s} readOnly />}
        </>
      ) : task && s && handIn ? (
        <RmfFile task={task} t={0} readOnly handIn={{ name: (progress.answers[`${stepKey(task.id, s.n)}#ONB-RMF`] ?? "").trim() }} />
      ) : task && rmf !== null ? (
        <RmfFile task={task} t={rmf} readOnly={sealed} />
      ) : task && deliverable === "register" ? (
        <>
          {/* A compare step's calls sit over the table, so a document window opened beside the modal
              (at the right edge on a laptop) covers the instructions, never the calls. */}
          {s && regOf(task.id, s.n)?.compare?.step === s.n && (
            <div className="shrink-0 border-b border-[#DDE1E8] bg-white px-4 pb-3">
              <CompareWork task={task} s={s} />
            </div>
          )}
          {/* A drawing the step reads above its table (T9.1: dataset PHY's floor plan). */}
          {s && regOf(task.id, s.n)?.figure?.[s.n] === "phy" && <PhyPlan />}
          {regHandIn && regsIn.length > 1 ? (
            // T6.1's Sheet 4 first: the work, then the files it is handed in with. T3.2's and T5.1's Sheet 2 stay below.
            [...regsIn].sort((a, b) => +!!b.first - +!!a.first).map((r) => (
              <div key={r.code} className="shrink-0">
                <RegisterWork task={task} s={s} of={r} readOnly={sealed} />
              </div>
            ))
          ) : (
            <div className="shrink-0">
              <RegisterWork task={task} s={s} readOnly={sealed} />
            </div>
          )}
          {/* A register handed in with its file's other tables (F2.1 CLS-RES: tier labels, transmission). */}
          {regHandIn && s && briefOf(task.id, s.n) && <BriefWork task={task} s={s} readOnly />}
        </>
      ) : task && deliverable === "brief" ? (
        <BriefWork task={task} s={s} readOnly={sealed} />
      ) : toolKey === "home|My Organisation" ? (
        <BothOrgs />
      ) : task && s && (workKind(s, desk) === "grid" || progress.grids?.[gridKey(task.id, toolKey)]) ? (
        // The task's register as filled so far; only a fill-in step may edit it.
        <GridWork taskId={task.id} toolKey={toolKey} readOnly={sealed || workKind(s, desk) !== "grid"} />
      ) : (
        <Screen toolKey={toolKey} />
      )}
      {desk.guard[sec] && !deliverable && <Guard text={desk.guard[sec]} />}
    </>
  );
}

/** Both organisations, one at a time, each in the same tabbed record the header windows show. */
function BothOrgs() {
  const { desk } = useDesk();
  const [k, setK] = useState<"A" | "B">("A");
  const org = desk.orgs[k] as OrgFull;
  return (
    <div className="flex min-h-[420px] flex-1 flex-col bg-white">
      <Assignment />
      <div className="flex shrink-0 border-b border-[#DDE1E8]">
        {(["A", "B"] as const).map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setK(x)}
            className={`relative flex-1 border-r border-[#DDE1E8] px-4 py-2.5 text-left last:border-r-0 focus-ring ${k === x ? "bg-white" : "bg-[#F7F8FA] hover:bg-[#F3F4F7]"}`}
          >
            <span className="flex items-center gap-1.5 text-[11.5px] text-[#5B6474]">
              <OrgMark k={x} orgs={desk.orgs} />
              <span><span className="font-semibold" style={{ color: orgCss(x).text }}>Org {x}</span> · {x === "A" ? "your main organisation" : "your second organisation"}</span>
            </span>
            <span className={`block text-[14px] leading-snug ${k === x ? "font-bold text-[#111827]" : "font-semibold text-[#3F4757]"}`}>{desk.orgs[x].name}</span>
            {k === x && <span className="absolute inset-x-0 -bottom-px h-[3px]" style={{ background: ORG_TONE[x].solid }} aria-hidden />}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        <OrgDetails key={k} org={org} />
      </div>
    </div>
  );
}

/** The tool's own screen: the pack's mock-up, or one of the two built live. */
function Screen({ toolKey }: { toolKey: string }) {
  const { desk, progress, here, start } = useDesk();
  const sec = toolKey.split("|")[0];
  const mock = screenOf(desk, toolKey, here?.task);

  if (sec === "help")
    return (
      <dl className="grid gap-3 p-4">
        {helpEntries(desk).map(([t, d]) => (
          <div key={t} className="rounded border border-[#DDE1E8] bg-white px-4 py-3">
            <dt className="text-[13.5px] font-semibold text-slate-900">{t}</dt>
            <dd className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{d}</dd>
          </div>
        ))}
      </dl>
    );
  if (mock?.dyn === "inbox") return <div className="p-4"><Inbox /></div>;
  if (toolKey === "policies|Policy Library") return <PolicyLibrary />;
  if (toolKey === "learn|Reference pages") return <ReferencePages />;
  if (toolKey === "learn|Glossary") return <GlossaryPage />;
  if (toolKey === "learn|Week 0 orientation") return <Week0 tool />;
  if (toolKey === "home|My plan") return <Plan />;
  if (toolKey === "learn|Knowledge Checks") return <Tests />;
  if (toolKey === "evidence|Capture Screenshot" && mock)
    return <ToolScreen mock={{ ...mock, pl: { ...(mock.pl as object), h: ["Evidence ref", "View", "Filter", "Rows", "UTC", "SHA-256"], r: allCaptures(progress).map((c) => [c.ref, c.viewTitle, c.filter, String(c.ids.length), c.utc, c.sha]) } }} flush />;
  if (mock?.dyn === "tasks") {
    const week = here ? desk.tasks[here.task].week : 1;
    const ids = desk.order.filter((t) => desk.tasks[t].week === week);
    const th = "border-b border-r border-[#DDE1E8] border-r-[#E9ECF1] px-3.5 py-[9px] font-semibold last:border-r-0";
    const td = "border-b border-r border-[#E9ECF1] px-3.5 py-[11px] align-top last:border-r-0";
    return (
      <>
        <div className="overflow-x-auto border-b border-[#DDE1E8] bg-white">
          <table className="w-full min-w-[640px] border-collapse text-[13px]">
            <thead className="bg-[#F7F8FA] text-left text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">
              <tr>{["Task", "Title", "Org", "Due", "Steps", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {ids.map((t) => {
                const x = desk.tasks[t];
                const n = x.steps.filter((st) => progress.done[stepKey(t, st.n)]).length;
                const cur = here?.task === t;
                const status = progress.submitted[t] ? "Submitted" : n ? "In progress" : "Open";
                const chip = status === "Submitted" ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]" : status === "In progress" ? "border-[#C7CBF5] bg-[#EEF0FF] text-[#3730A3]" : "border-[#DDE1E8] bg-[#F7F8FA] text-[#3F4757]";
                const bg = cur ? "bg-[#F3F4FF]" : "";
                return (
                  <tr key={t} className="hover:[&>td]:bg-[#FAFAFC]">
                    <td className={`${td} ${bg} font-mono text-[12px] font-semibold ${cur ? "text-[#3730A3] shadow-[inset_3px_0_0_#4338CA]" : "text-[#111827]"}`}>{t}</td>
                    <td className={`${td} ${bg} ${cur ? "font-semibold" : "font-medium"} text-[#111827]`}>{x.title}</td>
                    <td className={`${td} ${bg} text-[#3F4757]`}><OrgName org={x.org} orgs={desk.orgs} /></td>
                    <td className={`${td} ${bg} whitespace-nowrap ${cur ? "font-semibold text-[#92400E]" : "text-[#111827]"}`}>{fmtDay(dueDate(start, x.dueDay))}</td>
                    <td className={`${td} ${bg} whitespace-nowrap font-mono`}>{n} / {x.steps.length}</td>
                    <td className={`${td} ${bg}`}>
                      <span className={`inline-block whitespace-nowrap rounded-[3px] border px-[7px] py-0.5 text-[12px] font-semibold ${chip}`}>{status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {here && <Folders taskId={here.task} />}
        {(mock.pl as { note?: string }).note && <Guard text={(mock.pl as { note?: string }).note!} />}
      </>
    );
  }
  if (!mock) return <p className="p-4 text-[13.5px] text-[#5B6474]">This tool has no screen in this release.</p>;
  // T7.2's and T12.1's review records are the case those tasks work from, with "accepted with review comments" planted
  // in them: shown bare, they read as reviews of the learner's own hand-ins, asking for resubmits nobody made and
  // contradicting their real scores (tester, 4 Nov). Said, above the table, for what they are.
  if (toolKey === "home|Waiting On" && here && desk.tp[`${toolKey}#${here.task}`])
    return (
      <>
        <p data-exercise-records className="flex items-start gap-2 border-b border-[#C7CBF5] bg-[#EEF0FF] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#312E81]">
          <Icon name="info" size={14} className="mt-[3px] shrink-0" />
          <span>
            <strong className="font-semibold">Exercise data for {here.task}.</strong> These are the review records this task works from, written for the exercise as if returned for your deliverables. They are not reviews of your actual hand-ins: no reviewer has read your work or asked you to resubmit it, and your scores are unchanged.
          </span>
        </p>
        {/* Each code with the name the programme gives the deliverable (testing team, 23 Nov 2026: "the codes are not explained"). */}
        <ToolScreen
          mock={{ ...mock, pl: { ...mock.pl, r: ((mock.pl as { r?: string[][] }).r ?? []).map(([code, ...rest]) => {
            const name = Object.values(desk.tasks).flatMap((t) => t.subs).find((x) => x.code === code)?.name;
            return [name ? `${code} · ${name}` : code, ...rest];
          }) } }}
          flush
        />
      </>
    );
  return <ToolScreen mock={mock} flush standards={LISTS_STANDARDS.has(toolKey)} />;
}

/** A reading step's work: confirm the screen has been read. */
function ReadConfirm({ task, s, readOnly }: { task: Task; s: Step; readOnly: boolean }) {
  const { progress, update } = useDesk();
  const key = stepKey(task.id, s.n);
  const on = (progress.acks[key] ?? []).includes("read");
  const toggle = () => update((p) => ({ ...p, acks: { ...p.acks, [key]: on ? [] : ["read"] } }));
  return (
    <label className={`mt-3 flex items-start gap-3 rounded border px-3 py-2.5 text-[14px] ${on ? "border-[#BBF7D0] bg-[#F0FDF4]" : "cursor-pointer border-[#DDE1E8] hover:border-[#C9CED8]"}`}>
      <input type="checkbox" checked={on} disabled={readOnly} onChange={toggle} className="mt-0.5 h-4 w-4 accent-[#16A34A]" />
      <span className="font-medium text-[#111827]">I have read the worked example on this screen</span>
    </label>
  );
}

/** One statement of the step: the full instruction when the title is only its start. */
export function StepText({ s }: { s: Step }) {
  const stem = s.t.replace(/(…|\.\.\.)$/, "").trim();
  // A Lead Implementer step's text opens with its extension's name, which the header's step line carries.
  const w = s.w.replace(LI_TAG, "");
  const repeats = !w || w === s.t || w.startsWith(stem);
  // A per-row decision: the question and its guidance; the options are the drop-downs themselves.
  if (s.kind === "each") {
    // GRC 101's rebuild (docs/li101) takes the options out: the question then runs straight into its Guidance.
    const w = s.w.replace(LI_TAG, "").replace(/^decide \(for each item\):\s*/i, "");
    const head = w.split(/\s*(?:Options:|Guidance:|Scored\b)/)[0];
    const guidance = w.match(/Guidance:[^]*?(?=\s*Scored\b|$)/)?.[0] ?? "";
    return (
      <>
        <h3 className="text-[17px] font-bold leading-[1.35] tracking-[-0.01em] text-[#111827] [text-wrap:balance]">{head}</h3>
        {guidance && <p className="mt-2 text-[14px] leading-[1.55] text-[#3F4757]">{guidance.replace(/^Guidance:\s*(\w)/, (_, c: string) => c.toUpperCase())}</p>}
      </>
    );
  }
  if (s.kind === "pick") {
    // Ends at its options, or at "Then:" where the rebuild took the options out (docs/li101): part 2 is said below.
    const question = s.w.split(/\s*(?:Options|Then):/)[0].replace(LI_TAG, "").replace(/^decide:\s*/i, "").trim();
    return <h3 className="text-[17px] font-bold leading-[1.35] tracking-[-0.01em] text-[#111827] [text-wrap:balance]">{question}</h3>;
  }
  return repeats ? (
    <h3 className="text-[17px] font-bold leading-[1.35] tracking-[-0.01em] text-[#111827] [text-wrap:balance]"><Marked text={w || s.t} /></h3>
  ) : (
    <>
      <h3 className="text-[17px] font-bold leading-[1.35] tracking-[-0.01em] text-[#111827] [text-wrap:balance]"><Marked text={s.t} /></h3>
      {/* What to do, as numbered actions; the title above already says the first words. */}
      <StepInstruction opened text={w.startsWith(s.t) ? w.slice(s.t.length).replace(/^[\s.?:]+/, "") : w} className="mt-2.5" />
    </>
  );
}

/** The step's own work: what it reads, then the form, list or walk its kind takes. On a mentor's page the question was
 *  just above, in full (step-view.tsx), so its one-line summary is left out. */
export function StepWork({ task, s, readOnly }: { task: Task; s: Step; readOnly: boolean }) {
  const { desk, progress, frozen } = useDesk();
  const n = s.n;
  const kind = workKind(s, desk);
  return (
    <>
      {/* A per-row decision reads first; any other step lists its sources (UX101 W4, C-05). */}
      {!(frozen && s.kind === "pick") && <StepReadFirst s={s} className="mb-3" sources={s.kind !== "each"} />}
      {/* A decision first; then the work the pack puts after it, in the shape that work takes. */}
      {s.kind === "pick" ? (
        <>
          {/* The question was answered and checked in the step's row (the modal opens only then):
              here it is one line, and the step's own work is part 2. */}
          {!frozen && <PartHead n={1} label="Decided" />}
          {!frozen && <DecisionSummary task={task} s={s} />}
          {!frozen && <PartHead n={2} label={thenLabel(task, s)} />}
          {rmfTable(s) === null && !regOf(task.id, n)?.steps[n] && briefOf(task.id, n)?.steps[n] === undefined && !frozen && (
            <StepInstruction text={thenOf(s)} />
          )}
        </>
      ) : (
        // A per-row decision made in its register is made there, once: no second list here.
        s.kind !== "do" && !regOf(task.id, n)?.steps[n] && <Work task={task} s={s} readOnly={readOnly} />
      )}
      <DashReadWork task={task.id} n={n} readOnly={readOnly} />
      {LADDER[task.id]?.[n] ? (
        <LadderWork task={task} s={s} ladder={LADDER[task.id][n]} />
      ) : STUDY[task.id]?.[n] ? (
        <StudyWork task={task} s={s} prompts={STUDY[task.id][n]} />
      ) : regOf(task.id, n)?.helper?.[n] ? (
        <RuleHelper task={task} s={s} helper={regOf(task.id, n)!.helper![n]} />
      ) : regOf(task.id, n)?.tree?.[n] ? (
        <TreeWork task={task} s={s} tree={regOf(task.id, n)!.tree![n]} />
      ) : regOf(task.id, n)?.checklist?.[n] ? (
        <ChecklistWork task={task} s={s} chk={regOf(task.id, n)!.checklist![n]} />
      ) : regOf(task.id, n)?.consistency?.step === n ? (
        <ConsistencyWork task={task} s={s} />
      ) : regOf(task.id, n)?.split?.[n] ? (
        <SplitWork task={task} s={s} />
      ) : regOf(task.id, n)?.compare?.step === n ? (
        <p className="mt-3 text-[13.5px] leading-snug text-[#111827]">Compare each office on the left, above the register.</p>
      ) : regOf(task.id, n)?.report?.step === n ? (
        <ReportWork task={task} s={s} />
      ) : regOf(task.id, n)?.steps[n] ? (
        <>
          <RegisterProgress task={task} s={s} />
          {/* A step that fills a register and hands the files in (T6.2 step 6: the KPI, then LVR-REC and LVR-KPI):
              the files are named and submitted once its answers are checked. */}
          {kind === "submit" && (!regOf(task.id, n)?.checkRows?.[n] || progress.rowChecks?.[`${task.id}-${n}`]) && <SubmitWork task={task} s={s} readOnly={readOnly} />}
        </>
      ) : briefOf(task.id, n)?.steps[n] !== undefined ? (
        <BriefProgress task={task} s={s} />
      ) : rmfTable(s) !== null ? (
        <RmfProgress task={task} t={rmfTable(s)!} />
      ) : kind === "submit" ? (
        <SubmitWork task={task} s={s} readOnly={readOnly} />
      ) : s.kind !== "do" ? null : kind === "read" ? (
        <ReadConfirm task={task} s={s} readOnly={readOnly} />
      ) : kind === "grid" ? (
        <GridProgress task={task} s={s} />
      ) : kind === "copy" ? (
        <CopyWork task={task} s={s} readOnly={readOnly} />
      ) : kind === "log" ? (
        <LogWork task={task} s={s} readOnly={readOnly} />
      ) : (
        <Work task={task} s={s} readOnly={readOnly} />
      )}
    </>
  );
}

/** The end of "Done when …": what finishes this step. */
export function doneWhen(desk: Desk, progress: Progress, task: Task, s: Step): string {
  const n = s.n;
  const asks = asksOf(desk, progress, task.id, n).length;
  return `${LADDER[task.id]?.[n] ? `you reach rule ${LADDER[task.id][n].rule}'s first yes for the lit row` : STUDY[task.id]?.[n] ? `you have found all ${STUDY[task.id][n].length} in ${STUDY[task.id][n][0]?.col === -1 ? "the worked section" : regOf(task.id, n)?.studyAll?.includes(n) || regOf(task.id, n)?.rows.every((r) => !regOf(task.id, n)!.mine(r, desk)) ? regOf(task.id, n)!.code : regOf(task.id, n)?.rows.some((r) => !regOf(task.id, n)!.mine(r, desk)) ? "the worked rows" : "the template"}` : workKind(s, desk) === "read" ? "you have read the screen and confirmed it" : s.o}${asks ? `, with the dashboard question${asks > 1 ? "s" : ""} above answered` : ""}`;
}

/** The step in hand, worked inside its tool. Editable until the task is submitted. */
function WorkPanel({ task, s, toolKey, onClose, onGuide }: { task: Task; s: Step; toolKey: string; onClose: () => void; /** Replays the step's walk-through. */ onGuide?: () => void }) {
  const [folded, setFolded] = useState(false);
  const { desk, progress, complete, openTask, start } = useDesk();
  const n = s.n;
  const key = stepKey(task.id, n);
  const done = !!progress.done[key];
  // A View of finished work reads like a sealed task: nothing to change, nothing to mark.
  const sealed = useContext(ViewOnly) || !!progress.submitted[task.id];
  const next = task.steps[n];

  const goNext = () => {
    if (!next) {
      openTask(task.id, 0);
      onClose();
      return;
    }
    openTask(task.id, next.n);
    // The next step is done elsewhere, or is a decision: back to the steps. A decision's question is
    // answered in its row first; only then is its "Then" work opened.
    if (next.key !== toolKey || next.kind === "pick") onClose();
  };
  const markDone = () => {
    complete("step", key);
    goNext(); // a decision's feedback was read when its pick was checked
  };

  // Wide tables want the room (tester, 3 Dec). Wide screens only: below 981px the panel sits under the table.
  // ponytail: not remembered between steps, and a walk-through started while folded cannot point here. Persist if asked.
  if (folded)
    return (
      <aside aria-label={`Your work for step ${n}, hidden`} className="hidden flex-[0_0_44px] flex-col items-center gap-2 border-l border-[#E3E5EA] bg-white py-3 min-[981px]:flex">
        <button type="button" data-guide="panel-show" onClick={() => setFolded(false)} title="Show the step panel" aria-label="Show the step panel" className="grid h-8 w-8 place-items-center rounded-lg border border-[#DFE2F5] text-[#4338CA] hover:bg-[#EEF0FF] focus-ring">
          <Icon name="chevronLeft" size={14} />
        </button>
        <span className={`grid h-[26px] w-[26px] place-items-center rounded-full text-[13px] font-bold text-white tabular-nums ${done ? "bg-[#16A34A]" : "bg-[#4338CA]"}`}>{n}</span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6474] [writing-mode:vertical-rl]">Step panel</span>
      </aside>
    );

  return (
    <aside aria-label={`Your work for step ${n}`} className="flex min-w-0 flex-[1_1_380px] flex-col border-l border-[#E3E5EA] bg-white max-[980px]:border-l-0 max-[980px]:border-t min-[981px]:max-h-full min-[981px]:flex-[0_0_400px] min-[981px]:overflow-hidden">
      <div className="flex items-center gap-2.5 border-b border-[#E3E5EA] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
        <button type="button" data-guide="panel-hide" onClick={() => setFolded(true)} title="Hide this panel to widen the table" aria-label="Hide this panel to widen the table" className="-ml-1.5 hidden h-7 w-7 place-items-center rounded-lg text-[#5B6474] hover:bg-[#F3F4F7] focus-ring min-[981px]:grid">
          <Icon name="chevronRight" size={14} />
        </button>
        <span className={`grid h-[26px] w-[26px] place-items-center rounded-full text-[13px] font-bold text-white tabular-nums ${done ? "bg-[#16A34A]" : "bg-[#4338CA]"}`}>{n}</span>
        <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-[#111827]">
          {task.id}<span className="mx-1 text-[#9CA3AF]">·</span>Step {n} of {task.steps.length}
        </span>
        {done && !sealed && <span className="ml-auto text-[12px] text-[#15803D]">{s.kind === "pick" ? "Done · decision locked" : "Done · you can still change it"}</span>}
        {onGuide && (
          <button
            data-guide="show-me-how"
            type="button"
            onClick={onGuide}
            className={`${done && !sealed ? "" : "ml-auto"} inline-flex items-center gap-1.5 rounded-lg border border-[#DFE2F5] bg-white px-3 py-[7px] text-[13px] font-semibold text-[#4338CA] hover:border-[#C7CBF5] hover:bg-[#EEF0FF] focus-ring`}
          >
            <Icon name="play" size={12} /> Show me how
          </button>
        )}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8, transition: { duration: 0.1 } }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div data-guide="step-text" className="border-b border-[#E3E5EA] px-4 py-4 sm:px-5 sm:pb-5 sm:pt-[22px]">
            <StepText s={s} />
          </div>
          <div className="flex-1 border-b border-[#E3E5EA] px-4 pb-4 sm:px-5 [&>*:first-child]:mt-4">
            <StepWork task={task} s={s} readOnly={sealed} />
          </div>
          <p className="flex items-center gap-2 border-b border-[#C8ECD5] bg-[#EFFBF3] px-4 py-3.5 text-[13.5px] text-[#166534] sm:px-5">
            <Icon name="checkCircle" size={16} className="shrink-0 text-[#16A34A]" />
            <span>
              <strong className="font-semibold">Done when</strong> {doneWhen(desk, progress, task, s)}
            </span>
          </p>
        </motion.div>
      </AnimatePresence>
      {!sealed && !done && <MessageNotice task={task} n={s.n} />}
      <footer className="flex shrink-0 items-stretch bg-[#F7F8FA]">
        <span className="flex flex-1 items-center px-4 py-3 text-[12px] text-[#5B6474]">
          {/* A locked button says why, naming the next thing to do (owner, 2 Nov 2026). */}
          {!done && !sealed && lockedWhy(desk, progress, task, s, start) ? (
            <span data-guide="complete-why" className="inline-flex items-start gap-1.5 text-[12.5px] font-medium text-[#78350F]">
              <Icon name="info" size={14} className="mt-px shrink-0" /> {lockedWhy(desk, progress, task, s, start)}
            </span>
          ) : done ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
              <Icon name="checkCircle" size={15} /> Complete
            </span>
          ) : next?.kind === "pick" ? (
            // A question is answered in its row of the step list, whatever tool its second part uses.
            `Step ${next.n} is a question, in the step list.`
          ) : next && next.key === toolKey ? (
            `Step ${next.n} is also done here.`
          ) : next ? (
            next.key ? `Step ${next.n} is done in ${next.tool}.` : `Step ${next.n} is done in the step list.`
          ) : (
            "This is the last step."
          )}
        </span>
        {done ? (
          s.kind === "pick" ? (
            <button type="button" onClick={goNext} className="inline-flex min-h-12 items-center gap-1.5 border-l border-[#DDE1E8] bg-[#4338CA] px-5 text-[14px] font-semibold text-white hover:brightness-90 focus-ring">
              Next step <Icon name="arrowRight" size={14} />
            </button>
          ) : (
            <button type="button" onClick={onClose} className="inline-flex min-h-12 items-center gap-1.5 border-l border-[#DDE1E8] bg-[#111827] px-5 text-[14px] font-semibold text-white hover:brightness-110 focus-ring">
              Done <Icon name="check" size={14} />
            </button>
          )
        ) : (
          <button
            type="button"
            data-guide="mark-complete"
            disabled={sealed || !stepAnswered(desk, progress, task, s, start)}
            onClick={markDone}
            className="min-h-12 border-l border-[#DDE1E8] bg-[#4338CA] px-5 text-[14px] font-semibold text-white hover:brightness-90 focus-ring disabled:cursor-not-allowed disabled:bg-[#E3E6EC] disabled:text-[#6B7280] disabled:hover:brightness-100"
          >
            Mark step complete
          </button>
        )}
      </footer>
    </aside>
  );
}

const th = "border-b border-r border-[#DDE1E8] border-r-[#E9ECF1] px-3.5 py-[9px] text-left font-semibold last:border-r-0";
const td = "border-b border-r border-[#E9ECF1] px-3.5 py-[9px] align-top last:border-r-0";

/** The mentee's assignment, as Home › My Organisation states it: ID, start date, each task's owner. */
function Assignment() {
  const { desk, start, here } = useDesk();
  const week = here ? desk.tasks[here.task].week : 1;
  const ids = desk.order.filter((t) => desk.tasks[t].week === week);
  return (
    <div className="grid border-b border-[#DDE1E8] bg-[#F7F8FA] text-[13px] sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
      <dl className="grid content-start gap-2 border-[#DDE1E8] px-4 py-3 max-sm:border-b sm:border-r">
        <div><dt className="text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">Mentee ID</dt><dd className="font-mono font-semibold text-[#111827]">{desk.mentee}</dd></div>
        <div><dt className="text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">Start date</dt><dd className="font-mono font-semibold text-[#111827]">{dmy(start)}</dd></div>
      </dl>
      <table className="w-full border-collapse">
        <thead className="text-[11px] uppercase tracking-[0.06em] text-[#5B6474]"><tr><th className={th}>Task</th><th className={th}>Task owner</th></tr></thead>
        <tbody>
          {ids.map((t) => (
            <tr key={t}><td className={`${td} font-mono text-[12px] font-semibold text-[#111827]`}>{t}</td><td className={`${td} text-[#111827]`}>{desk.tasks[t].owner}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The task's four platform folders, under My Tasks. */
function Folders({ taskId }: { taskId: string }) {
  const { desk } = useDesk();
  const names = ["00_Admin — signed forms", "01_Inputs — what you receive (read-only)", "02_Working — your drafts", "03_Submission — final files"];
  return (
    <div data-guide="folders" className="@container border-b border-[#DDE1E8] bg-white">
      <p className="border-b border-[#E9ECF1] bg-[#F7F8FA] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">{taskId} · your folders</p>
      {/* The paths are copied character for character, so one is never broken across lines: in a
          narrow window (the side window beside Onboarding record) each label sits above its path. */}
      <dl className="text-[13px]">
        {folders(desk, desk.tasks[taskId]).map((f, i) => (
          <div key={f} className="grid gap-0.5 border-b border-[#E9ECF1] px-3.5 py-2 last:border-b-0 @[520px]:grid-cols-[45%_1fr] @[520px]:gap-3">
            <dt className="text-[12.5px] text-[#3F4757]">{names[i]}</dt>
            <dd className="whitespace-nowrap font-mono text-[12.5px] text-[#111827]">{f}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Home › My plan: every due date of the 12 weeks from the mentee's own start, tests included. */
function Plan() {
  const { desk, start, here } = useDesk();
  const date = (d: Date) => fmtDay(d);
  const rows = desk.weeks.flatMap((w) => {
    // "KC-01", or "FGE (Foundation Gate Exam)"
    const m = (w.kc ?? "").match(/^(\S+)(?: \((.+)\))?$/);
    return [
      ...desk.order.filter((t) => desk.tasks[t].week === w.n).map((t) => ({ wk: w.n, id: t, org: desk.tasks[t].org as string, title: desk.tasks[t].title, due: date(dueDate(start, desk.tasks[t].dueDay)) })),
      ...(m ? [{ wk: w.n, id: m[1], org: "", title: m[2] ?? "Knowledge check", due: date(testDue(start, w.n)) }] : []),
    ];
  });
  return (
    <div data-guide="plan" className="overflow-x-auto border-b border-[#DDE1E8] bg-white">
      <table className="w-full min-w-[560px] border-collapse text-[13px]">
        <thead className="bg-[#F7F8FA] text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">
          <tr>{["Wk", "Task / test", "Due", "Title", "Org"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={here?.task === r.id ? "bg-[#F3F4FF]" : ""}>
              <td className={`${td} font-mono text-[12px] text-[#5B6474]`}>{r.wk}</td>
              <td className={`${td} font-mono text-[12px] font-semibold text-[#111827]`}>{r.id}</td>
              <td className={`${td} whitespace-nowrap font-semibold text-[#111827]`}>{r.due}</td>
              <td className={`${td} text-[#111827]`}>{r.title}</td>
              <td className={`${td} text-[#3F4757]`}>{r.org && <OrgName org={r.org} orgs={desk.orgs} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Learn & Grow › Knowledge Checks: the twelve tests, each due on the mentee's own date (the pack's screen lists the
 * canonical calendar's), its standing (best score, open, or what it waits for) and a button that opens it as the
 * desk's screen (knowledge-check.tsx).
 */
function Tests() {
  const { desk, start, closeTool, frozen } = useDesk();
  const pass = new Map(((screenOf(desk, "learn|Knowledge Checks")?.pl as { r?: string[][] })?.r ?? []).map((r) => [r[1]?.split(" ")[0], r[3]]));
  const rows = desk.weeks.flatMap((w) => {
    const m = (w.kc ?? "").match(/^(\S+)(?: \((.+)\))?$/);
    return m ? [{ wk: w.n, id: m[1], title: m[2] ?? "Knowledge check", due: fmtDay(testDue(start, w.n)), pass: pass.get(m[1]) ?? "" }] : [];
  });
  return (
    <div data-guide="tests" className="border-b border-[#DDE1E8] bg-white">
      <p className="flex items-start gap-2 border-b border-[#E9ECF1] bg-[#F7F8FA] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#3F4757]">
        <Icon name="info" size={14} className="mt-[3px] shrink-0 text-[#5B6474]" />
        <span>A test opens once you submit the tasks of its week.{!frozen && " Open one to take it, or to read your results."}</span>
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[13px]">
          <thead className="bg-[#F7F8FA] text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">
            <tr>{["Wk", "Test", "Due", "Pass mark", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={`${td} font-mono text-[12px] text-[#5B6474]`}>{r.wk}</td>
                <td className={`${td} text-[#111827]`}><span className="font-mono text-[12px] font-semibold">{r.id}</span> <span className="text-[#3F4757]">{r.title}</span></td>
                <td className={`${td} whitespace-nowrap text-[#111827]`}>{r.due}</td>
                <td className={`${td} text-[#3F4757]`}>{r.pass}</td>
                <td className={td}>
                  <span className="flex items-center gap-2">
                    <KcChip id={r.id} />
                    {!frozen && <button type="button" data-test-open={r.id} onClick={() => { openKc(r.id); closeTool("learn|Knowledge Checks"); }} className="whitespace-nowrap rounded-md border border-[#DDE1E8] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#3730A3] hover:bg-[#F5F6FF] focus-ring">Open</button>}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * The first item the step in hand tags, scrolled into view when a list opens: SITL-POL-016 sits some twenty rows
 * down the library, and the owner had to scroll to find it (T5.1 step 1).
 */
function useCitedInView() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("[data-cited]")?.scrollIntoView({ block: "center" });
  }, []);
  return box;
}

/** The Policy Library's documents: the group's, and the addenda of the mentee's own two organisations. */
function libraryDocs(desk: Desk) {
  const own = new Set(Object.values(desk.orgs).map((o) => (o as { addendum?: string }).addendum));
  return desk.library.docs.filter(([code]) => !code.startsWith("SITL-ADD-") || own.has(code));
}

/**
 * Policies › Policy Library: the group's documents and the addenda of the mentee's two organisations,
 * each opening in its own window. The pack's mock-up listed codes only, with nothing behind them, so
 * a step that said "open SITL-ADD-16 Section 2" had no way in from the toolbar. A document the step in hand
 * cites carries the step's tag, as a tool does in its menu.
 */
function PolicyLibrary() {
  const { desk, here, openTool, progress } = useDesk();
  const step = here ? desk.tasks[here.task].steps[here.n - 1] : undefined;
  const task = here ? desk.tasks[here.task] : undefined;
  // A step whose rows each name their own policy (T3.2 steps 3 and 6) tags those.
  const cited = new Set([...(task && step ? stepSources(task, step.n, step.refs.docs) : []).map(([id]) => id), ...(task && step ? rowDocs(task.id, step.n, progress) : [])]);
  // Search (UX101 W4, C-05): a document's code, its title or one of its section headings.
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const hits = (d: (typeof desk.library.docs)[number]) => (d[2] ?? []).filter(([, h]) => needle && h.toLowerCase().includes(needle));
  const docs = libraryDocs(desk).filter((d) => !needle || `${d[0]} ${d[1]}`.toLowerCase().includes(needle) || hits(d).length > 0);
  const box = useCitedInView();
  const groups: [string, typeof docs][] = [
    ["Your organisations' addenda", docs.filter(([c]) => c.startsWith("SITL-ADD-"))],
    ["Group documents", docs.filter(([c]) => !c.startsWith("SITL-ADD-") && !c.startsWith("SRC-"))],
    // Copies of official sources saved for a regulatory brief (T11.2): kept with the brief, as evidence of the text as read.
    ["Saved regulatory sources", docs.filter(([c]) => c.startsWith("SRC-"))],
  ];
  return (
    <div ref={box} data-guide="policy-library" className="grid gap-4 bg-white p-4">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents and section headings" aria-label="Search the Policy Library" className="w-full rounded border border-[#DDE1E8] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#6B7280] focus-ring" />
      {needle && docs.length === 0 && <p className="text-[13px] text-[#5B6474]">No document or section heading matches “{q.trim()}”.</p>}
      {groups.filter(([, list]) => list.length > 0).map(([h, list]) => (
        <section key={h}>
          <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">{h}</h3>
          <ul className="divide-y divide-[#E9ECF1] rounded border border-[#DDE1E8]">
            {list.map(([code, title, outline]) => (
              <li key={code}>
                <button
                  type="button"
                  data-doc={code}
                  data-cited={cited.has(code) || undefined}
                  onClick={() => openTool(`doc|${code}`)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-[#F7F8FA] focus-ring ${cited.has(code) ? "bg-[#FFFBF2] shadow-[inset_3px_0_0_#D97706]" : ""}`}
                >
                  <span className="shrink-0 font-mono text-[12px] font-semibold text-[#111827]" style={{ width: `${Math.max(13, ...list.map(([c]) => c.length))}ch` }}>{code}</span>
                  <span className="min-w-0 flex-1 text-[#3F4757]">
                    {title}
                    {needle && hits([code, title, outline]).slice(0, 3).map(([n, h]) => <span key={n} className="block text-[12px] text-[#5B6474]">{/^\d/.test(n) ? `Section ${n}` : n} · {h}</span>)}
                  </span>
                  {cited.has(code) && <span className="shrink-0 rounded-[3px] bg-[#FDE7B8] px-1.5 py-0.5 text-[11px] font-semibold text-[#78350F]">Step {here?.n}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Learn › Reference pages: the reference sheets the programme cites ("Ref-ISMS processes", "Ref-Maturity Model" …), each
 * opening in its own window. The pages the step in hand cites carry its tag, as a cited document does in
 * the Policy Library.
 */
function ReferencePages() {
  const { desk, here, openTool } = useDesk();
  const step = here ? desk.tasks[here.task].steps[here.n - 1] : undefined;
  const cited = new Set(step?.refs.pages ?? []);
  const box = useCitedInView();
  return (
    <div ref={box} data-guide="reference-pages" className="bg-white p-4">
      <ul className="divide-y divide-[#E9ECF1] rounded border border-[#DDE1E8]">
        {Object.keys(desk.pages).sort().map((id) => (
          <li key={id}>
            <button
              type="button"
              data-page={id}
              data-cited={cited.has(id) || undefined}
              onClick={() => openTool(`page|${id}`)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-[#F7F8FA] focus-ring ${cited.has(id) ? "bg-[#FFFBF2] shadow-[inset_3px_0_0_#D97706]" : ""}`}
            >
              <span className="min-w-0 flex-1 font-medium text-[#111827]">{id}</span>
              {cited.has(id) && <span className="shrink-0 rounded-[3px] bg-[#FDE7B8] px-1.5 py-0.5 text-[11px] font-semibold text-[#78350F]">Step {here?.n}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
