/**
 * GRC 101 v1.8.8 desk content — the shape the engine produces for one mentee.
 *
 * ponytail: `loadDesk` reads the sample mentee (M2610-00001) extracted by
 * scripts/build-desk-sample.py. Phase 1 swaps the fetch for the backend's /me/desk, which runs the
 * engine per mentee and keeps answer keys server-side. Nothing else here changes.
 */
import { api } from "../api";
import { allEntries, setGlossaryDesk } from "./glossary";
import { CANONICAL, CANONICAL_START, calDay, calWeekdayDmy, deepMap, deskIdentityNow, swapper, type DeskIdentity } from "./names";

export type Table = { h: string[]; r: string[][] };
export type StepKind = "do" | "pick" | "each";

export interface Step {
  n: number;
  t: string;
  w: string;
  tool: string;
  key: string;
  o: string;
  sec: string;
  kind: StepKind;
  opt: string[] | null;
  why: string | null;
  did: string | null;
  help: string;
  li: string | null;
  refs: { rules: string[]; /** [document, sections cited] */ docs: [string, string[]][]; pages: string[]; tpls: string[]; ds: string[]; clauses: string[] };
}

export interface Task {
  id: string;
  week: number;
  title: string;
  obj: string;
  krs: string[];
  inputs: string[];
  dueDay: number;
  hrs: number;
  org: "A" | "B" | "AB";
  orglbl: string;
  owner: string;
  support: string;
  rev: string;
  subs: { code: string; name: string; fmt: string }[];
  refs: string[];
  card: Record<string, string | string[]>;
  meta: { stage: string; thread: string; domains: string[]; builds: string[]; feeds: string[]; sec: string; tool: string; template: string; record: string };
  panel: { tool: string; stamp: string; kind: string; pl: Partial<Table> };
  steps: Step[];
  li: string[];
  inj: string[];
  weight: number;
  ndec: number;
  /** His Tasks sheet: "GRC method practised" ("C.ii Map controls to compliance frameworks") and "Responsibility". */
  method: string;
  resp: string;
}

export interface Week {
  n: number; ph: string; th: string; obj: string; lead: string; deliver: string; resp: [string, string][];
  /** How the week runs: the Monday brief, the messages, the pre-written help. */
  meet: string;
  support: [string, string][];
  crit: string[];
  gate?: string; kc?: string;
  tasks?: string[];
}
export interface Inject {
  task: string; id: string; type: string; sim_notice: string; notice: string; options: string[];
  sender: string; ref: string; assess: string; dueDay: number;
  /** What to do with it, in the pack's words ("Read the situation.", "Add the rows…"). */
  steps: string[];
  /** Minutes after the task is first opened that the message arrives. */
  release_offset_min: number;
}
export interface Org {
  key: "A" | "B"; name: string; short: string; office: string; offices: string[]; industry: string;
  context: string; standards?: unknown; legal_note?: string;
}
export interface Section { t: string; sub: string; tools: { n: string; d: string; k: string; /** Week it opens, when later than its section. */ u?: number }[] }
export interface ToolMock { tool: string; stamp: string; kind: string; pl: Record<string, unknown>; /** Built live: "tasks" (this week's tasks) or "inbox" (the task messages). */ dyn?: "tasks" | "inbox" }
/** A platform screen as a task sees it: a task with its own data on a shared screen has it under "<key>#<task>" (T6.2's
 *  leavers on Access Reviews › Terminated User Check, which shows T6.1's review to every other task). */
export const screenOf = (desk: { tp: Record<string, ToolMock> }, key: string, task?: string | null): ToolMock | undefined =>
  (task ? desk.tp[`${key}#${task}`] : undefined) ?? desk.tp[key] ?? desk.tp[`${key.split("|")[0]}|*`];
export interface LiExt { id: string; host: string; week: number; title: string; hours: number; clauses: string; obj: string; kr: string }

export interface Desk {
  mentee: string;
  version: string;
  orgs: Record<"A" | "B", Org>;
  weeks: Week[];
  order: string[];
  tasks: Record<string, Task>;
  rules: Record<string, [string, string]>;
  pages: Record<string, Table>;
  tpls: Record<string, [string, string, string, string]>;
  ds: Record<string, Table>;
  docs: Record<string, string>;
  inj: Record<string, Inject>;
  sections: Record<string, Section>;
  secs: ({ k: string; l: string; u: number } | null)[];
  ut: { k: string; l: string }[];
  tp: Record<string, ToolMock>;
  /** Section key → the rule that governs work in it ("Evidence must be dated…"). */
  guard: Record<string, string>;
  cards: Record<string, [string, string | string[]][]>;
  notes: Record<string, [number, string, string, string, string][]>;
  li: Record<string, LiExt>;
  litrack: { title: string; hours: number; obj: string; note: string };
  people: { office: [string, string, string, string[], string[]][]; human: [string, string, string][] };
  connections: { stages: string[][]; threads: string[][]; links: string[][] };
  library: { docs: [string, string, [string, string][]][] };
  iso: Record<string, string>;
  help: [string, string][];
  /** The five pass rules, in the manual's words. */
  gates: string[];
  domains: Record<string, string>;
  programme: { title: string; weeks: number; hours_per_week: string; model: string };
  /** The Lead Implementer workbook's ISO coverage: requirement, type, week, task(s), implementation depth (scripts/build-li101.py). */
  isocov?: [string, string, number, string, string][];
  /** Example text of the typed register cells, "<register>|<column>[|<step>]" (scripts/build-li101.py). */
  placeholders?: Record<string, string>;
}

/**
 * The areas of responsibility a task practises, from his "Responsibility" column: the head before the dash, without
 * notes in brackets, split on ";". "Regulatory research; framework mapping" → both. The record's domain lines (Reports,
 * Career, CV) read this; backend/scripts/build_desk_catalog.py `_areas` does the same for the server.
 */
export const areasOf = (resp: string): string[] =>
  (resp ?? "")
    .replace(/\s*\([^)]*\)/g, "")
    .split(/\s+[—–]\s+/)[0]
    .split(/;\s*/)
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => a[0].toUpperCase() + a.slice(1));

export const WEEK0_TOOL = "Week 0 orientation";
/** The glossary names rules, tasks and controls from the learner's own copy of the content. */
const inGlossary = (d: Desk): Desk => {
  setGlossaryDesk(d);
  // Week 0 (UX101 W10) is reopened from Learn; it is a screen of its own, not pack content.
  const learn = d.sections.learn;
  if (learn && !learn.tools.some((t) => t.n === WEEK0_TOOL)) {
    learn.tools.push({ n: WEEK0_TOOL, d: "Warm-up before F1.1, ungraded", k: "L11" });
    d.tp[`learn|${WEEK0_TOOL}`] = { tool: WEEK0_TOOL, stamp: "Ungraded", kind: "list", pl: {} };
  }
  const g = d.tp["learn|Glossary"];
  if (g) g.stamp = `${allEntries().length} entries`;
  return d;
};
let cached: Promise<Desk> | null = null;
// The desk in the learner's names (lib/desk/names.ts), copied once per identity; the canonical one is the file itself.
let shown: { who: DeskIdentity; desk: Promise<Desk> } | null = null;
export function loadDesk(token?: string): Promise<Desk> {
  // Course content is served to a signed-in, entitled learner only (src/proxy.ts), revalidated on every load (api.content).
  // `token`: the mentor portal's own (lib/mentor.ts); a learner's page leaves it out.
  // A failed load is not kept, so the next caller (Try again, or the page once signed in) asks again.
  if (!cached) {
    const p = (cached = api.content("/desk/sample.json", token).then((r) => {
      if (!r.ok) throw new Error(`Desk content failed to load (${r.status})`);
      return r.json();
    }));
    p.catch(() => {
      if (cached !== p) return;
      cached = null;
      shown = null;
    });
  }
  const who = deskIdentityNow();
  if (who === CANONICAL) return cached.then(inGlossary);
  if (shown?.who !== who) shown = { who, desk: cached.then((d) => inGlossary(onCalendar(deepMap(d, swapper(CANONICAL, who)), who.start || CANONICAL_START))) };
  return shown.desk;
}

/**
 * The two screens that list the programme calendar, dated from the learner's start (in place, on the learner's copy):
 * Home › Calendar's "Starts" (week n starts 7·(n−1) days after the start, as the desk header says) and Learn & Grow ›
 * Knowledge Checks' "Due" (the week's last day, testDue). The content writes both for a Mon 05 Oct start.
 */
export function onCalendar(d: Desk, start: string): Desk {
  const rows = (k: string) => ((d.tp[k]?.pl as { r?: string[][] } | undefined)?.r ?? []);
  for (const r of rows("home|Calendar")) r[1] = calWeekdayDmy(calDay(start, 7 * (Number(r[0].slice(1)) - 1)));
  for (const r of rows("learn|Knowledge Checks")) r[2] = calWeekdayDmy(calDay(start, 7 * Number(r[0]) - 1));
  return d;
}

/** The eight questions, in the order the mentee meets them: what, how, why, then the rest.
 *  `card` is the task-card key in the content; `title`, where set, is what the screen says instead. */
/**
 * The help on a step, behind its "Help with this step" button. Trimmed 2026-10-15 to what the row
 * does not already say: How's plain-English note now sits inside Do, Where and Deliver are the
 * "Do this step in … / Done when" bar, Learn's rules are under Reference, Impact repeated Why.
 */
export const QUESTIONS = [
  { key: "do", label: "Do", icon: "qDo", card: "What will I do" },
  { key: "why", label: "Why", icon: "qWhy", card: "Why am I doing this" },
  { key: "hint", label: "Hints", icon: "bolt", card: "Hints" },
  { key: "read", label: "Reference", icon: "qRead", card: "What to read or refer", title: "References" },
] as const;
export type QuestionKey = (typeof QUESTIONS)[number]["key"];
/** The heading a question shows on screen. */
export const qTitle = (q: (typeof QUESTIONS)[number]): string => ("title" in q ? q.title : q.card);

/** "KR2 — … · Activities 3–4" / "· Activity 7" / "· Activities 10–14 of T3.1" → [3, 4]. */
export function krActivities(kr: string): number[] {
  // "Activities 1–3, 6": a list of steps and ranges (T12.1's KR1 named step 6 after its range).
  const m = kr.match(/Activit(?:y|ies)\s+(\d+(?:\s*[–-]\s*\d+)?(?:\s*,\s*\d+(?:\s*[–-]\s*\d+)?)*)/);
  if (!m) return [];
  return m[1].split(",").flatMap((part) => {
    const [a, b = a] = part.split(/[–-]/).map((x) => Number(x.trim()));
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

export function krFor(task: Task, n: number): { kr: string; index: number } | null {
  const index = task.krs.findIndex((k) => krActivities(k).includes(n));
  return index < 0 ? null : { kr: task.krs[index], index };
}

/** "KR2 — Sample size … · Activities 3–4" → { tag: "KR2", text: "Sample size …" }. */
export function splitKr(kr: string): { tag: string; text: string } {
  // Split at the first dash only: KR2 of F1.2 quotes "Optional — not mapped".
  const at = kr.indexOf(" — ");
  const [tag, rest] = at < 0 ? [kr, ""] : [kr.slice(0, at), kr.slice(at + 3)];
  return { tag, text: rest.replace(/\s*·\s*Activit.*$/, "") };
}

// ── Schedule. A mentee starts any day; week n opens 7·(n−1) days after their start. ──

const DAY = 86_400_000;
export function dayIndex(start: Date, now = new Date()): number {
  // Whole calendar days between two local midnights. Rounded: a clock change inside the span makes it an hour short
  // or long, and a floor then counted a day too few (a learner in a clock-changing country, start late October).
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - start.getTime()) / DAY);
}
/** The mentee's start date ("2026-10-08") as local midnight; today when none is set. */
export function startOf(iso: string | null | undefined): Date {
  const d = iso ? new Date(`${iso.slice(0, 10)}T00:00:00`) : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function weekOpen(week: number, start: Date, now = new Date()): boolean {
  return dayIndex(start, now) >= (week - 1) * 7;
}
export function currentWeek(start: Date, now = new Date()): number {
  return Math.min(12, Math.max(1, Math.floor(dayIndex(start, now) / 7) + 1));
}
export function dueDate(start: Date, dueDay: number): Date {
  // By the calendar, not by milliseconds: 24 h after local midnight is 23:00 the day before once the clocks go back.
  const d = new Date(start); d.setDate(d.getDate() + dueDay);
  return d;
}
export const fmtDay = (d: Date) => `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${dmy(d)}`;
/** A week's test (KC-01, FGE…) is due on the last day of its week: Sun 11 Oct for a Mon 05 Oct start. */
export const testDue = (start: Date, week: number) => dueDate(start, week * 7 - 1);
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** 05-OCT-2026: the date format the pack asks the mentee to write. */
export const dmy = (d: Date) => `${String(d.getDate()).padStart(2, "0")}-${MON[d.getMonth()]}-${d.getFullYear()}`;

/**
 * A reading step ("Nothing to produce — you read …") is worked by reading the screen and confirming
 * it. Returns the parts to confirm, or null for a step that produces something. (v1.8.9 turned the
 * one step that read both organisations into copying from them, Onboarding record · Assignment.)
 */
export function readingParts(s: Step): string[] | null {
  return /^nothing to produce/i.test(s.o) ? ["read"] : null;
}

/** The Onboarding record's tables, in file order (forms.ts RMF names them from this). */
export const RMF_TABLES = ["Assignment", "Folders", "Week 1 dates"] as const;
/** "Onboarding record · Folders filled (4 folder paths)" → 1: the Onboarding record table a step fills. */
export function rmfTable(s: Step): number | null {
  const m = s.o.match(/Onboarding record · (Assignment|Folders|Week 1 dates)/);
  return m ? RMF_TABLES.indexOf(m[1] as (typeof RMF_TABLES)[number]) : null;
}

/** A register cell the pack leaves for the mentee: "copy", "copy from …", "calc", or blank. */
export const isFillCell = (c: unknown) => /^(copy\b.*|calc)$/i.test(String(c ?? "").trim()) || String(c ?? "").trim() === "";
/** A register cell a decision step fills: "◆" or "◆ Decide". */
export const isDecideCell = (c: unknown) => String(c ?? "").trim().startsWith("◆");

/**
 * How a "do" step is worked, from what the pack says it produces:
 *   read — "Nothing to produce — you read …": read it and confirm (readingParts);
 *   grid — "Values copied …" in a register with cells left to fill: fill them in the register;
 *   copy — "Values copied …" anywhere else: the value(s) plus where they came from;
 *   form — "Onboarding record · <table> filled": fill that table (lib/desk/forms);
 *   submit — "… submitted with manifest": name each file by the convention, submit, get a receipt;
 *   log  — "Step ticked in the work log": tick it, time-stamped;
 *   note — anything else: a short note of what was done.
 */
export type WorkKind = "read" | "grid" | "copy" | "log" | "form" | "submit" | "note";
export function workKind(s: Step, desk: Desk): WorkKind {
  if (s.kind === "do" && rmfTable(s) !== null) return "form";
  if (readingParts(s)) return "read";
  // "Values copied …", "Four organisation labels copied with source", "Section 2 copied with source"
  if (/\bcopied\b/i.test(s.o)) {
    const pl = desk.tp[s.key]?.pl as { h?: unknown[]; r?: unknown[][] } | undefined;
    return pl?.h && pl.r?.some((r) => r.some(isFillCell)) ? "grid" : "copy";
  }
  if (/\bsubmitted\b/.test(s.o)) return "submit";
  if (/^step ticked in the work log/i.test(s.o)) return "log";
  return "note";
}

/** Reference ids an activity cites, flattened for the "Read" view. */
export type RefKind = "rule" | "page" | "tpl" | "ds" | "doc" | "clause";
export function stepRefs(s: Step): { kind: RefKind; id: string }[] {
  const r = s.refs;
  return [
    ...r.rules.map((id) => ({ kind: "rule" as const, id })),
    ...r.pages.map((id) => ({ kind: "page" as const, id })),
    ...r.tpls.map((id) => ({ kind: "tpl" as const, id })),
    ...r.ds.map((id) => ({ kind: "ds" as const, id })),
    // A document citation carries its sections: "SITL-ADD-16#7", "SITL-ERM-001#6.2–6.4".
    ...r.docs.map(([id, secs]) => ({ kind: "doc" as const, id: secs.length ? `${id}#${secs.join(",")}` : id })),
    ...r.clauses.map((id) => ({ kind: "clause" as const, id })),
  ];
}
