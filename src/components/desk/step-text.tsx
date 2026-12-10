"use client";

import { Fragment, useMemo, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { ORG_TONE, type OrgKey } from "@/lib/desk/org-tone";
import { deskIdentityNow } from "@/lib/desk/names";
import { lookup } from "@/lib/desk/glossary";
import { GlossText, GlossTip } from "./gloss-tip";

/**
 * How a step's words are set on the desk (owner, 4–5 Nov 2026): say what to do, once, plainly.
 *
 * - A toolbar path is drawn as a chip in ONE place per view — the step's "where" (the Where column, the tool
 *   window's top bar) — and stays plain text everywhere else, so the eye is sent to one place, not four.
 * - An instruction is split into its sentences. Sentences that tell you to do something are numbered and
 *   set dark; sentences that only explain sit between them in quiet type, so the actions read as a list.
 */

/** One toolbar path, set as a chip: section › tool. */
export function PathChip({ path, wrap = false }: { path: string; wrap?: boolean }) {
  const parts = path.split(/\s*›\s*/);
  return (
    <span className={`mx-0.5 inline-flex max-w-full items-center gap-1 ${wrap ? "flex-wrap" : "whitespace-nowrap"} rounded border border-[#C7CBF5] bg-[#EEF0FF] px-1.5 py-px align-baseline text-[0.92em] font-semibold leading-[1.45] text-[#3730A3]`}>
      <Icon name="grid" size={11} className="shrink-0 opacity-70" />
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <Icon name="chevronRight" size={11} className="shrink-0 opacity-60" />}
          <span className={wrap ? "" : "truncate"}>{p}</span>
        </Fragment>
      ))}
    </span>
  );
}

// The pack's instructions open each action with its verb ("Check each value…", "Open the file…"), or with a
// short lead before it ("For each rejected item, choose…"). Anything else explains rather than instructs.
const VERBS =
  "add|answer|apply|bring|change|check|choose|click|compare|complete|copy|correct|count|decide|do|fill|find|give|list|mark|match|name|open|pick|place|put|read|record|repeat|save|select|start|submit|test|tick|type|use|walk|work|write";
export const ACTION = new RegExp(`^(?:(?:${VERBS})\\b|(?:for each|for every|in|with|before|then|if|once|when|after)\\b[^.]*?,\\s*(?:then\\s+)?(?:${VERBS})\\b|then\\s+(?:${VERBS})\\b)`, "i");

/** Sentences, kept whole across "e.g." and "i.e.". */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/(?<=[.!?]["”’]?)\s+(?=[A-Z0-9"“(<*▶])/)) {
    // Also across a full stop inside a bold value ("**Already Level 3. Gap: …**"): split there, each half showed its two
    // asterisks (T7.1 step 6, 1 Dec 2026).
    if (out.length && (/\b(e\.g|i\.e|Req|Sec)\.$/i.test(out[out.length - 1]) || (out[out.length - 1].match(/\*\*/g) ?? []).length % 2)) out[out.length - 1] += ` ${part}`;
    else out.push(part);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

/**
 * A step's instruction: actions numbered and dark, explanations quiet between them. `opened`: the step is
 * shown inside its tool window, where the file or screen it says to open is already in front of the learner
 * and the window's top bar names whatever opens beside it, so "Open …" sentences are dropped.
 */
export function StepInstruction({ text, opened = false, className = "" }: { text: string; opened?: boolean; className?: string }) {
  const lines = useMemo(() => {
    const ls = sentences(text).filter((s) => !(opened && /^open\b/i.test(s))).map((s) => ({ s, act: ACTION.test(s) }));
    // Every step reads as a list (owner, 11 Nov 2026): an instruction with no verb-led sentence still leads with its first.
    if (ls.length && !ls.some((l) => l.act)) ls[0].act = true;
    return ls;
  }, [text, opened]);
  if (!lines.length) return null;
  const acts = lines.filter((l) => l.act).length;
  let n = 0;
  return (
    <ol className={`flex flex-col gap-1.5 ${className}`}>
      {lines.map(({ s, act }, i) =>
        act ? (
          <li key={i} className="flex gap-2.5 text-[14px] leading-[1.6] text-[#111827]">
            {/* Numbered when there is an order to follow; one action alone gets a bullet. */}
            {acts > 1 ? (
              <span className="mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#4338CA] text-[10.5px] font-bold text-white tabular-nums">{++n}</span>
            ) : (
              <span aria-hidden className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#4338CA]" />
            )}
            <span className="min-w-0"><Marked text={s} /></span>
          </li>
        ) : (
          <li key={i} className="pl-[28px] text-[14px] leading-[1.5] text-[#6B7280]"><Marked text={s} /></li>
        ),
      )}
    </ol>
  );
}

// What to look at and what to press, picked out of the instruction and the guide cards alike (owner, 11 Nov 2026):
// documents and their sections in amber, the platform's buttons drawn as buttons, toolbar sections and tools as
// indigo-tinted text (the path's chip stays in its one place per view), columns, rows, fields and values in a quiet
// tint, codes as mono chips, the orange "Step N" tag as the tag, the learner's organisations in their own colour.
// Bold in a guide means "look at this": `**x**` is classified the same way, and only a whole emphasised sentence
// ("**The two dates are yours.**", "**Never share MFA codes**") stays plain bold.

/** The toolbar's sections and their tools, as `desk.sections` names them (step-text.test.ts holds them to sample.json). */
export const SECTIONS = ["Home", "Evidence", "Frameworks", "Access Reviews", "Risk Register", "Vendors", "Control Testing", "Policies", "Awareness", "Regulatory Watch", "Learn", "Inbox", "Systems"];
export const TOOLS = [
  "My plan", "My Tasks", "Waiting On", "Calendar", "My Organisation", "My Scores",
  "Capture Screenshot", "Import Log / Report", "Upload Config File", "Link to Control", "Evidence Library", "Audit Requests (PBC)", "Defect Codes",
  "Framework Library", "Map Control", "Gap Finder", "Export Mapping",
  "Privilege Check",
  "New Risk", "Score Risk", "Assign Owner", "Mitigation Tracker", "Asset Register",
  "Vendor Intake", "Set Risk Tier", "Contract & DPA Check",
  "Test Plan", "Vulnerability Remediation Check", "Configuration Check", "Restore Test Review", "Record Result", "Raise Finding",
  "Policy Library", "New from Template", "Review & Redline", "Map to Framework", "Version History",
  "Content Templates", "Newsletter Builder",
  "Regulation Tracker", "Add Update", "Briefing Builder", "Obligations Register", "RoPA & Data Flows",
  "Framework Quick Reference", "Glossary", "Business Risk Translator", "Working time", "Rule tables", "Sentence frames", "Knowledge Checks", "Reference pages",
  // The Tech Lab on Systems: five required simulators, one per sprint (lib/desk/labs.ts).
  "LedgerSim", "AppAdmin", "LogLens", "NetShield", "DataSentry",
];
/** Learn › Reference pages, by name (`desk.pages`), and the documents named by a word rather than a code. */
export const PAGES = [
  "Ref-Rules", "Ref-Test rules", "Ref-27002 attributes", "Ref-Certification card", "Ref-ISMS processes",
  "TSA-16 Office_Deployment", "Ref-Maturity Model", "Ref-Policy portal",
  // T3.2 and the later sprints: the Lead Implementer task library (li-sprints.json), one page per control.
  "LI-A.5.1", "LI-A.5.2", "LI-A.5.3", "LI-A.5.4", "LI-Q fixed questions",
  // T12.1: the files of the management-review pack.
  "Ref-Review pack",
  // T4.1: sprint 2's deep dives (their first citation is in T11.2's Review Deck, hence here).
  "LI-A.5.9", "LI-A.5.12",
  // T5.2: sprint 4a's deep dive.
  "LI-A.5.8",
  // T11.2: the Review Deck's fixed questions.
  "RV-Q fixed questions", "Ref-Review references",
  // T4.1: sprint 2's other controls.
  "LI-A.5.10", "LI-A.5.11", "LI-A.5.13", "LI-A.5.14",
  // T6.1: sprint 4's control.
  "LI-A.6.3",
  // T6.1: the Group ISMS communication plan (SITL-POL-020 Section 5 names it).
  "Ref-Communications",
  // T4.2: sprint 3's controls.
  "LI-A.5.6", "LI-A.5.7",
  // T7.1: sprint 6's controls.
  "LI-A.5.15", "LI-A.5.16", "LI-A.5.17", "LI-A.5.18",
  // T7.2: sprint 7's controls, and rule L19's sheet (the cloud shared-responsibility model and fixed questions).
  "LI-A.5.19", "LI-A.5.20", "LI-A.5.21", "LI-A.5.22", "LI-A.5.23", "Ref-Cloud",
  // T9.1: sprint 10's controls.
  "LI-A.7.1", "LI-A.7.2", "LI-A.7.3", "LI-A.7.4", "LI-A.7.5", "LI-A.7.6", "LI-A.7.7", "LI-A.7.8", "LI-A.7.9", "LI-A.7.10", "LI-A.7.11", "LI-A.7.12", "LI-A.7.13", "LI-A.7.14",
  // T8.2: sprint 9's controls.
  "LI-A.5.29", "LI-A.5.30", "LI-A.5.31", "LI-A.5.32", "LI-A.5.33", "LI-A.5.34", "LI-A.5.35", "LI-A.5.36",
  // T8.1: sprint 8's controls.
  "LI-A.5.5", "LI-A.5.24", "LI-A.5.25", "LI-A.5.26", "LI-A.5.27", "LI-A.5.28", "LI-A.6.8",
  // T9.2: sprint 11's controls.
  "LI-A.8.1", "LI-A.8.2", "LI-A.8.3", "LI-A.8.4", "LI-A.8.5", "LI-A.8.6", "LI-A.8.7", "LI-A.8.8", "LI-A.8.13", "LI-A.8.14", "LI-A.8.15", "LI-A.8.16", "LI-A.8.17",
  // T10.1: sprint 12's controls, and the Manila systems' owners and zones (his input "SITL-TSA-16 Asset_System_Map sheet").
  "LI-A.8.9", "LI-A.8.24", "LI-A.8.10", "LI-A.8.11", "LI-A.8.12", "LI-A.8.18", "LI-A.8.19", "LI-A.8.20", "LI-A.8.21", "LI-A.8.22", "LI-A.8.23", "TSA-16 Asset_System_Map",
  // T10.2: sprint 13's controls, and the pack's sampling table (rule R15).
  "LI-A.8.28", "LI-A.8.32", "LI-A.8.25", "LI-A.8.33", "LI-A.8.34", "LI-A.8.26", "LI-A.8.27", "LI-A.8.29", "LI-A.8.30", "LI-A.8.31", "Ref-Sampling",
  // T6.2: sprint 5's controls, and the wiki page of step 2.
  "LI-A.6.1", "LI-A.6.7", "LI-A.5.37", "LI-A.6.5", "LI-A.6.2", "LI-A.6.4", "LI-A.6.6", "Ref-Wiki backup page",
];
const DOC_WORDS = ["Charter", "Defect Codes"];

/** The platform's buttons, as the desk components label them. Marked wherever they appear. */
const BUTTONS = [
  "Check my answers", "Check my answer", "Mark step complete", "Mark complete", "Submit task", "Submit attempt", "Save again", "Save to 02_Working", "Yes, lock my rows", "Yes, lock my pick", "Yes, lock my answers", "Yes, check my answers", "Yes, lock this section", "Yes, submit and seal", "Next step",
  "▶ Show me how", "Show me how", "Report a problem", "Report data issue", "Check consistency again", "Check consistency", "Check this capture",
  "Put back a row", "Record Tier [N\\d]", "Record (?:Pass|Accept|Reject|Fails?)", "Try again", "Answer again", "Start the check", "Close tool",
  "Type instead", "Draw instead", "Clear filters", "Capture evidence", "Open and sign", "Back to step", "Open Inbox", "Show the \\d+ worked rows?",
  "None of my items shows unmasked data",
];
/** Labels that are also ordinary words: a button only when bold, quoted, or after "click"/"press"/… */
const SHORT_BUTTONS = "Save|Sign|Submit|Upload|Send|Reply|Edit|View|Open|Next|Back|Record|Accept|Reject|Fails|Skip|Keep|Close|Clear|Got it|Show me";
const VERB = "(?:[Cc]lick|[Pp]ress|[Tt]ap|[Ss]elect)\\s+(?:the\\s+|on\\s+)?";
const alt = (xs: string[]) => [...xs].sort((a, b) => b.length - a.length).map(esc).join("|");
function esc(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

const NUM = "\\d+(?:\\.\\d+)*";
const RANGE = `${NUM}(?:\\s*(?:[–-]|to|and|,)\\s*${NUM})*`;
const DOC = [
  `\\bSITL-[A-Z]+-\\d+[A-Z]?(?:\\s+Sections?\\s+${RANGE})?`,
  `\\bSections?\\s+${RANGE}(?:, step \\d+)?`,
  `\\bSheets?\\s+\\d+(?:\\s*(?:[–-]|to|and)\\s*\\d+)?`,
  `\\b[Cc]lauses?\\s+${RANGE}`,
  `\\bAnnex [A-Z]\\b`,
  `\\bA\\.\\d+(?:\\.\\d+)+(?:\\s*(?:[–-]|to|and)\\s*A\\.\\d+(?:\\.\\d+)+)?\\b`,
  `\\bArticles?\\s+${RANGE}`,
  `(?<![\\w-])(?:${alt(PAGES)})(?![\\w-])`,
  `\\bRef-[A-Z0-9][\\w-]*`,
  `\\b[A-Z][a-z]+_[A-Z][\\w]*\\b`,
].join("|");
const BTN = [
  `(?<![\\w-])(?:${BUTTONS.join("|")})(?![\\w-])`,
  `(?<=${VERB}["“]?)(?:${SHORT_BUTTONS})\\b`,
  `(?<=\\b(?:[Aa]nswer|[Cc]lick|[Pp]ress|[Cc]hoose|[Pp]ick|Yes or|No or)\\s+)(?:Yes|No)\\b`,
  `\\bOpen [\\w' ]{1,40} →`,
  // The guide's own Next: "Next unlocks once it is right".
  `\\bNext(?= (?:unlocks|opens|is|stays|turns|becomes|→))`,
  `\\bSubmit(?= (?:opens|is|hands|stays|unlocks|does))`,
  // "click its Accept/Reject" is the cell's toggle. A bare "Accept or Reject" is a value (FIELD).
  `(?<=\\bits )Accept\\/Reject\\b`,
].join("|");
// A section, then "› Tool" (the tool's own name, or capitalised words for a deeper level).
const PATH = `\\b(?:${alt(SECTIONS)})(?: › (?:${alt(TOOLS)}|[A-Z][\\w&'-]*(?: (?:&|[A-Z][\\w&'-]*))*))+`;
// A tool by name anywhere; a section where it is clicked or opened ("Click Policies", "from the Inbox").
const TOOL = `(?<![\\w-])(?:${alt(TOOLS)})(?![\\w-])|(?<=${VERB}|\\b(?:[Oo]pen|in|from) the )(?:${alt(SECTIONS)})\\b(?! [a-z]+ frame\\b)`;
// "One A4 page" is paper, not a code; a hash name (SHA-256) is a value, shaded as one.
// A SOC 2 criterion (CC6.1) is one code: without its own pattern the chip took "CC6" and left ".1" outside it.
const CODE = `\\b(?!SHA-)(?:[A-Z](?:-[A-Z0-9]{2,}){2,}|[A-Z][A-Z0-9]+(?:-[A-Z0-9]+)+|T-[A-Z]{2,}|[FT]\\d{1,2}\\.\\d|CC\\d\\.\\d|[A-Z]{1,3}\\d{1,3}(?! pages?\\b))\\b`;
const FIELD = `\\bSHA-\\d+\\b|\\b(?:Accept|Reject)(?= or (?:Accept|Reject)\\b)|(?<=\\b(?:Accept|Reject) or )(?:Accept|Reject)\\b|(?<=\\bthe )[A-Z][\\w-]*(?: [a-z]+)* frame\\b|(?<![\\w.])\\.(?:xlsx|docx|pdf|csv)\\b|\\bOrg [AB]\\b|\\b[A-Z]-\\d{2,3}\\b|\\bcolumns?\\s+[A-Z](?:\\s*(?:to|and|[–-])\\s*[A-Z])?\\b|\\b[Rr]ows?\\s+\\d+(?:\\s*(?:to|and|[–-])\\s*\\d+)?\\b`;
const TAG = `(?<=\\btagged )Step \\d+`;
const whole = (re: string) => new RegExp(`^(?:${re})$`);
const [IS_BUTTON, IS_DOC, IS_CODE, IS_FIELD, IS_PATH, IS_TOOL] = [
  whole(`${BUTTONS.join("|")}|${SHORT_BUTTONS}|Open [^.]{1,40}`), whole(`${DOC}|${alt(DOC_WORDS)}`), whole(CODE), whole(FIELD), whole(PATH), whole(`${alt(TOOLS)}|${alt(SECTIONS)}|Learn & Grow`),
];

const SHORT = whole(SHORT_BUTTONS);
/** A phrase that opens with a document or its part: "SITL-POL-006 Section 3.1 bullet 5", "A.5.18 Access rights". */
const DOC_LED = new RegExp(`^(?:${DOC})\\b`);

export type MarkKind = "text" | "doc" | "btn" | "path" | "field" | "code" | "tag" | "bold" | "org";
export type MarkPart = { kind: MarkKind; text: string; org?: OrgKey };

/** What a bold or quoted phrase is, as a whole. `before`: the text just ahead of it ("click **X**", "**Yes** or **No**"). */
function classify(inner: string, before: string, quoted: boolean): MarkKind {
  // No bare Accept/Reject button exists (it is "Record Accept"); "marked **Reject**" is a column value.
  if (/^(?:Accept|Reject)$/.test(inner) && !new RegExp(`${VERB}["“]?$`).test(before)) return "field";
  // "Choose **Document** or **Record**": an option to pick, not the button of the same name.
  if (IS_BUTTON.test(inner) && !(SHORT.test(inner) && /\b(?:choose|pick|gets?|or|is|as)\s+(?:\*\*)?["“]?$/i.test(before))) return "btn";
  if (/^(?:Yes|No)$/.test(inner) && /\b(?:answer|click|choose|press|tap|pick|or)\s+(?:\*\*)?["“]?$/i.test(before)) return "btn";
  if (IS_DOC.test(inner) || DOC_LED.test(inner)) return "doc";
  if (IS_PATH.test(inner) || IS_TOOL.test(inner)) return "path";
  if (IS_CODE.test(inner)) return "code";
  if (IS_FIELD.test(inner)) return "field";
  // Whatever else is clicked is a button: "click **Show the 2 worked rows**".
  if (new RegExp(`\\b${VERB}["“]?$`).test(before)) return "btn";
  if (quoted) return "field";
  // A whole sentence set bold is emphasis, not a thing to find.
  return (/[.!?]$/.test(inner) && inner.split(" ").length > 2) || /^(?:Never|Always|Do not|Don't|Don’t)\b/.test(inner) ? "bold" : "field";
}

const reCache = new Map<string, RegExp>();
function markRe(orgs: string[]): RegExp {
  const key = orgs.join("|");
  let re = reCache.get(key);
  if (!re) {
    re = new RegExp(
      [
        `\\*\\*(?<bold>.+?)\\*\\*`,
        `(?<quote>"[^"]{2,60}"|“[^”]{2,60}”)`,
        ...(orgs.length ? [`(?<org>\\b(?:${orgs.map(esc).join("|")})\\b)`] : []),
        `(?<path>${PATH})`,
        `(?<doc>${DOC})`,
        `(?<btn>${BTN})`,
        `(?<tool>${TOOL})`,
        `(?<tag>${TAG})`,
        `(?<code>${CODE})`,
        `(?<field>${FIELD})`,
      ].join("|"),
      "g",
    );
    reCache.set(key, re);
  }
  return re;
}

/** The learner's organisations, longest name first. */
const orgNames = (): { name: string; k: OrgKey }[] =>
  (deskIdentityNow().orgs ?? []).flatMap((o) => [{ name: o.name, k: o.key }, { name: o.short, k: o.key }]).sort((a, b) => b.name.length - a.name.length);

/** A string cut into what to look at, what to press and plain text. Pure, so it can be checked without a browser. */
export function markParts(text: string): MarkPart[] {
  // A rail lead that is only a button's name ("Reply", "Record").
  if (SHORT.test(text)) return [{ kind: "btn", text }];
  const orgs = orgNames();
  const out: MarkPart[] = [];
  let last = 0;
  for (const m of text.matchAll(markRe(orgs.map((o) => o.name)))) {
    const g = m.groups ?? {};
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: "text", text: text.slice(last, at) });
    if (g.bold !== undefined) out.push({ kind: classify(g.bold, text.slice(0, at), false), text: g.bold });
    else if (g.quote) {
      const k = classify(g.quote.slice(1, -1), text.slice(0, at), true);
      // A quoted button reads as the button; a quoted value keeps its quotes inside the tint.
      out.push({ kind: k, text: k === "btn" ? g.quote.slice(1, -1) : g.quote });
    } else if (g.org) out.push({ kind: "org", text: g.org, org: orgs.find((o) => o.name === g.org)?.k });
    else out.push({ kind: g.doc ? "doc" : g.btn ? "btn" : g.path || g.tool ? "path" : g.tag ? "tag" : g.code ? "code" : "field", text: m[0] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

const MARK_CLASS: Record<Exclude<MarkKind, "text" | "org" | "bold">, string> = {
  tag: "whitespace-nowrap rounded-[3px] bg-[#FDE7B8] px-1.5 py-px text-[0.92em] font-semibold text-[#78350F]",
  doc: "whitespace-nowrap rounded-[3px] bg-[#FEF3C7] px-1 font-semibold text-[#111827]",
  btn: "whitespace-nowrap rounded-[5px] border border-[#C7CBF5] bg-white px-1.5 py-px text-[0.92em] font-semibold text-[#3730A3] shadow-[0_1px_0_#DDE1E8]",
  path: "rounded-[3px] bg-[#EEF0FF] px-1 font-semibold text-[#3730A3] [box-decoration-break:clone]",
  field: "rounded-[3px] bg-[#EDF1F6] px-1 font-semibold text-[#1F2937] [box-decoration-break:clone]",
  code: "whitespace-nowrap rounded-[3px] border border-[#DDE1E8] bg-[#F7F8FA] px-1 py-px font-mono text-[0.86em] font-semibold text-[#3F4757]",
};

/** An instruction's or a guide card's text with what to look at and what to press set apart. */
export function Marked({ text }: { text: string }) {
  return (
    <>
      {markParts(text).map((p, i) =>
        p.kind === "text" ? <GlossText key={i} text={p.text} />
        : p.kind === "bold" ? <strong key={i} className="font-semibold text-[#111827]"><Marked text={p.text} /></strong>
        : p.kind === "org" ? (
          <mark key={i} className="rounded-[3px] px-1 font-semibold [box-decoration-break:clone]" style={p.org ? { color: ORG_TONE[p.org].text, background: ORG_TONE[p.org].tint } : undefined}>{p.text}</mark>
        ) : p.kind === "btn" ? <span key={i} className={MARK_CLASS.btn}>{p.text}</span>
        : p.kind === "code" ? <code key={i} className={MARK_CLASS.code}>{((e) => (e ? <GlossTip entry={e}>{p.text}</GlossTip> : p.text))(lookup(p.text))}</code>
        : <mark key={i} className={MARK_CLASS[p.kind]}>{p.kind === "doc" || p.kind === "field" ? <GlossText text={p.text} rowIds /> : p.text}</mark>,
      )}
    </>
  );
}

/**
 * A note's text as lines a learner will read (owner, 16 Nov 2026: "the way it is written nobody is going to read
 * it"): one sentence a line; a rule named at its start lifted into a heading; "a; b" split in two; "Head: a; b; c"
 * as a head with its items under it; and the figures a learner acts on (days, dates, limits) set apart.
 * The words are never changed: only where they break and what stands out.
 */
export type NoteLine = { text: string; sub?: string[] };
export function noteLines(text: string): { rule?: string; lines: NoteLine[] } {
  const m = text.match(/^Rule ([RL]\d+)(?: \(Learn › Rule tables\))?:\s+/);
  const body = m ? text.slice(m[0].length) : text;
  const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const stop = (s: string) => (/[.!?:]["”’)]?$/.test(s) ? s : `${s}.`);
  // Figures stand out unless the writer already marked the sentence up.
  const mark = (s: string) =>
    s.includes("**")
      ? s
      : s.replace(/\b\d{4}-\d{2}-\d{2}\b|\b(?:Critical|High|Medium|Low) \d+\b|[≤≥<>=] ?\d+\b|\b\d+ (?:calendar |working |business )?(?:days?|hours?|weeks?|months?|years?)\b/g, "**$&**");
  const lines: NoteLine[] = [];
  for (const s of sentences(body)) {
    const parts = s.split(/;\s+/);
    const head = parts[0].match(/^(.+?):\s+(.+)$/);
    if (parts.length >= 3 && head) lines.push({ text: mark(`${head[1]}:`), sub: [head[2], ...parts.slice(1)].map((x) => mark(stop(up(x)))) });
    else if (parts.length === 2) lines.push({ text: mark(stop(parts[0])) }, { text: mark(up(parts[1])) });
    else lines.push({ text: mark(s) });
  }
  return { rule: m?.[1], lines };
}

/** A note set as a short list. `quiet`: grey and small, for a screen's footnote; otherwise the step's own note. */
export function NoteList({ text, guide, quiet = false, className = "" }: { text: string; guide?: string; quiet?: boolean; className?: string }) {
  const { rule, lines } = useMemo(() => noteLines(text), [text]);
  const size = quiet ? "text-[12.5px] leading-[1.55] text-[#5B6474]" : "text-[14px] leading-[1.5] text-[#111827]";
  if (!rule && lines.length === 1 && !lines[0].sub) return <p data-guide={guide} className={`${size} ${className}`}><Marked text={lines[0].text} /></p>;
  return (
    <div data-guide={guide} className={className}>
      {rule && (
        <p className="mb-1.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3730A3]">
          <Icon name="book" size={12} /> Rule {rule}
          <span className="font-normal normal-case tracking-normal text-[#5B6474]">in Learn › Rule tables</span>
        </p>
      )}
      <ul className="grid gap-1.5">
        {lines.map((l, i) => (
          <li key={i} className={`flex gap-2 ${size}`}>
            <span aria-hidden className={`mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full ${quiet ? "bg-[#B4BAC8]" : "bg-[#4338CA]"}`} />
            <span className="min-w-0">
              <Marked text={l.text} />
              {l.sub && (
                <ul className="mt-1 grid gap-1">
                  {l.sub.map((x, j) => (
                    <li key={j} className="flex gap-2">
                      <span aria-hidden className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full border border-[#8A91A3]" />
                      <span className="min-w-0"><Marked text={x} /></span>
                    </li>
                  ))}
                </ul>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A step's "where": its toolbar path as a chip, or the plain place when it is not one. `wrap` for a narrow
 *  column, where a one-line chip would cut both names to "Frame… › Framework…". */
export function Where({ tool, wrap = false }: { tool: string; wrap?: boolean }): ReactNode {
  return /›/.test(tool) ? <PathChip path={tool} wrap={wrap} /> : tool;
}
