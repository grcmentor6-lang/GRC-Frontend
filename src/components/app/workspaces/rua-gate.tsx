"use client";

// RUA readiness-gate workspace — faithful port of the design mockup's eight verb screens:
// R1 Study (per-control comprehension checks, unlocking in order) · R2 Inspect (field-purpose
// exercises with decoys) · R3 Acquire (prerequisite checklist + org-context acknowledgement) ·
// R4 Clarify (graded paraphrase or query→resolution per step) · R5 Confirm (contract restatement
// with anti-parrot meter + scope-boundary sort) · R6 Explain (concept deck, failed cards
// re-queue) · R7 Answer (one-way exam session with follow-up probes) · R8 Attest (five-criterion
// RAG ledger + gate decision).
//
// Two grading paths. Anything with an answer key — the comprehension checks, the field exercises,
// the scope sort — is decided by the deterministic engine (lib/rua-engine.ts). The four free-text
// cards (Clarify, Confirm, Explain, Answer) go to the AI mentor (lib/rua-ai.ts → POST
// /me/rua-check), with the engine kept as Layer 1's objective floor and as the fallback when the
// model is unreachable. The AI mentor grades the submitted payload again as Layer 2.

import { ExInput, ExTextarea } from "@/components/ui/example-field";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { type WorkspaceProps, useLift, seed, GivenNote } from "./kit";
import { Gloss } from "@/components/app/glossary";
import { MachineTag } from "@/components/app/machine-note";
import { StudyCard } from "@/components/app/study-card";
import { TabRail, PaneNav, resumeTab, type TabDef } from "./gates";
import { DocOpenStrip, FloatingDocs, useFloatingDocs } from "@/components/app/doc-windows";
import { type RuaTask } from "@/lib/rua-tasks";
import { type RuaRef } from "@/lib/rua-refs";
import { useTaskBundle } from "@/lib/task-bundle";
import { TASK_META, type TaskReference } from "@/lib/taskmeta";
import {
  microCheck, inspectExercise, inspectMiss, boundaryItems, followUp, lockSteps, preCheck,
  gradeParaphrase, gradeExplain, gradeAnswer, computeLedger, emptyProgress,
  wordCount, tokenize, jaccard, PARROT,
  type RuaProgress, type Ledger, type Rag, type GateDecision, type AnswerOutcome,
} from "@/lib/rua-engine";
import { aiCheck, type AiDim, type AiGrade } from "@/lib/rua-ai";

/* ── shared bits ── */

const RAG_CLS: Record<Rag, { chip: string; text: string; dot: string }> = {
  green: { chip: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  amber: { chip: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  red: { chip: "bg-rose-50", text: "text-rose-600", dot: "bg-rose-500" },
};

function Ring({ value, label }: { value: number; label: string }) {
  const R = 20, C = 2 * Math.PI * R;
  return (
    <div className="hidden sm:flex flex-col items-center shrink-0">
      <svg width="52" height="52" viewBox="0 0 52 52">
        <circle cx="26" cy="26" r={R} fill="none" stroke="#e2e8f0" strokeWidth="5" />
        <circle cx="26" cy="26" r={R} fill="none" stroke="#7c3aed" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${C * Math.min(1, value)} ${C}`} transform="rotate(-90 26 26)" />
        <text x="26" y="30" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">{label}</text>
      </svg>
    </div>
  );
}

function ScreenHead({ v, name, title, subtitle, ring }: { v: string; name: string; title: string; subtitle?: string; ring?: { value: number; label: string } }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center h-[18px] px-1.5 rounded bg-violet-50 text-violet-700 ring-1 ring-violet-200 text-[10px] font-mono font-semibold">{v}</span>
          <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-slate-400">{name}</span>
        </div>
        <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight leading-snug" style={{ textWrap: "pretty" }}>{title}</h3>
        {subtitle && <p className="mt-1 text-[12px] text-slate-500 tracking-tight leading-relaxed" style={{ textWrap: "pretty" }}><Gloss>{subtitle}</Gloss></p>}
      </div>
      {ring && <Ring value={ring.value} label={ring.label} />}
    </div>
  );
}

/** Mockup's VerbFooter — done label / hint + a continue button gated on the screen being done. */
function VerbFooter({ done, doneLabel, nextLabel, onNext, hint }: { done: boolean; doneLabel: string; nextLabel?: string; onNext?: () => void; hint: string }) {
  return (
    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
      {done
        ? <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-600"><Icon name="checkCircle" size={15} /> {doneLabel}</span>
        : <span className="text-[12px] text-slate-400 tracking-tight">{hint}</span>}
      {nextLabel && onNext && (
        <button onClick={onNext} disabled={!done}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[12px] font-medium bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-ring transition-colors shadow-[0_4px_14px_-4px_rgba(124,58,237,0.5)]">
          {nextLabel} <Icon name="arrowRight" size={14} />
        </button>
      )}
    </div>
  );
}

const btnPrimary = "inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold cursor-pointer focus-ring transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const btnGhost = "inline-flex items-center gap-1.5 rounded-lg bg-white ring-1 ring-slate-200 hover:bg-slate-50 text-slate-600 font-semibold cursor-pointer focus-ring transition-colors";

/* ── grading feedback, shared by the four free-text cards ── */

/**
 * One graded free-text answer, and which of the three paths graded it:
 *   ai       — the mentor model read it.
 *   fallback — the model was asked and couldn't answer; the workspace's own checks stood in.
 *   floor    — Layer 1 rejected it before the model was ever asked (too short, or a verbatim
 *              copy). Saying "the AI mentor was unavailable" here was simply untrue, and read as
 *              a broken integration when nothing was wrong.
 * The AI mentor fills `dims`; the deterministic paths have none to report for a paraphrase.
 */
interface CardGrade {
  passed: boolean;
  dims: AiDim[];
  avg: number | null;
  feedback: string;
  reasons: string[];
  by: "ai" | "fallback" | "floor";
}

const fromAi = (a: AiGrade): CardGrade => ({ passed: a.passed, dims: a.dims, avg: a.avg, feedback: a.feedback, reasons: [], by: "ai" });
const fromFloor = (reasons: string[]): CardGrade => ({ passed: false, dims: [], avg: null, feedback: "", reasons, by: "floor" });
const fromChecks = (passed: boolean, reasons: string[], dims: AiDim[] = [], avg: number | null = null): CardGrade =>
  ({ passed, dims, avg, feedback: "", reasons, by: "fallback" });
const EXPLAIN_DIMS = ["Accuracy", "Own words", "Depth", "Example"];

/** The score, every dimension by name, what would raise each one, and who graded it. Bare numbers
 *  in a row meant nothing on their own — a mentee could not tell what a "4" was measuring. */
function GradePanel({ g }: { g: CardGrade }) {
  const hints = g.dims.filter((d) => d.hint);
  return (
    <div className={`rounded-xl p-3.5 ring-1 ${g.passed ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200"}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-[12.5px] font-semibold ${g.passed ? "text-emerald-800" : "text-amber-800"}`}>
          {g.passed ? "Passed" : "Below threshold — revise and resubmit"}{g.avg !== null && ` · avg ${g.avg}/4 (pass ≥ 3)`}
        </span>
        {g.dims.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {g.dims.map((d, k) => (
              <span key={k} className={`inline-flex items-center gap-1 h-6 px-1.5 rounded-md text-[10px] font-semibold ${d.score >= 3 ? "bg-emerald-100 text-emerald-700" : d.score >= 2 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-600"}`}>
                {d.label} <span className="font-bold tabular-nums">{d.score}/4</span>
              </span>
            ))}
          </div>
        )}
      </div>
      {g.feedback && <p className="mt-2 text-[12px] text-slate-700 leading-relaxed" style={{ textWrap: "pretty" }}>{g.feedback}</p>}
      {(hints.length > 0 || g.reasons.length > 0) && (
        <ul className="mt-2 space-y-1">
          {hints.map((d, k) => (
            <li key={`h${k}`} className="text-[12px] text-slate-700 flex items-start gap-1.5"><Icon name="arrowRight" size={12} className="mt-0.5 shrink-0 text-slate-400" /><span><span className="font-semibold">{d.label}:</span> {d.hint}</span></li>
          ))}
          {g.reasons.map((r, k) => (
            <li key={`r${k}`} className="text-[12px] text-slate-700 flex items-start gap-1.5"><Icon name="arrowRight" size={12} className="mt-0.5 shrink-0 text-slate-400" />{r}</li>
          ))}
        </ul>
      )}
      {/* Both branches are machine output, so both wear the same provenance tag the rubric and the
          judgment verdict wear — a gate grade must never be mistaken for a mentor's decision. */}
      {g.by === "floor" ? (
        <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-slate-400">
          <Icon name="checkSquare" size={11} />
          Not sent to the mentor yet — fix the above first.
        </div>
      ) : (
        <MachineTag
          className="mt-2.5"
          label={g.by === "ai" ? "Generated · not a mentor decision" : "Generated · workspace checks · model unavailable"}
        />
      )}
    </div>
  );
}

type Patch = (mut: (p: RuaProgress) => void) => void;
interface PaneProps {
  task: RuaTask; taskCode: string; p: RuaProgress; patch: Patch; goVerb: (k: string) => void;
  /** This tab's programme-provided reference artifacts. */
  refs: RuaRef[];
  /** Opens a document in its own draggable floating window. */
  openDoc: (d: TaskReference) => void;
}

/** Refs with no `item` belong to the whole tab; the rest document one item each. */
const tabRefs = (refs: RuaRef[]) => refs.filter((r) => r.item === undefined);
const itemRef = (refs: RuaRef[], i: number) => refs.find((r) => r.item === i);

/** The reference document for one RUA item — a file row matching DocOpenStrip. */
function ItemDoc({ refs, idx, openDoc }: { refs: RuaRef[]; idx: number; openDoc: (d: TaskReference) => void }) {
  const r = itemRef(refs, idx);
  if (!r) return null;
  return (
    <div className="rounded-xl bg-white ring-1 ring-slate-200 flex items-center gap-2.5 px-3.5 py-2">
      <span className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-violet-50 text-violet-600"><Icon name="file" size={12} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium text-slate-800 tracking-tight truncate">{r.title}</span>
        <span className="block text-[10px] text-slate-400 tracking-tight truncate">{r.kind}</span>
      </span>
      <button onClick={() => openDoc(r)}
        className="shrink-0 h-7 px-2.5 rounded-md text-[11px] font-medium cursor-pointer focus-ring flex items-center gap-1 transition-colors text-violet-700 bg-violet-50 hover:bg-violet-100">
        <Icon name="arrowUpRight" size={12} /> Open
      </button>
    </div>
  );
}

/* ================= R1 · Study ================= */

function StudyPane({ task, taskCode, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const passedCount = task.controls.filter((_, i) => p.study[i]?.passed).length;
  const firstUnlocked = task.controls.findIndex((_, i) => !p.study[i]?.passed);
  const [open, setOpen] = useState(firstUnlocked === -1 ? 0 : firstUnlocked);
  const allDone = passedCount === task.controls.length;

  return (
    <div>
      <ScreenHead v="R1" name="Study" title="Study the governing controls & cross-walk"
        subtitle={`Work through each ${task.standard} reference for its intent, then pass the comprehension check. Controls unlock in order.`}
        ring={{ value: passedCount / Math.max(1, task.controls.length), label: `${passedCount}/${task.controls.length}` }} />
      {/* No step-level strip: the two tab-level study refs restate the control list and the
          cross-walk the pane already renders, and a list of five documents above three
          questions makes the mentee guess which one the question in front of them needs.
          Each control carries its own extract inline, directly above its check. */}
      <div className="space-y-2.5">
        {task.controls.map((c, i) => {
          const done = !!p.study[i]?.passed;
          const locked = firstUnlocked !== -1 && i > firstUnlocked;
          const isOpen = open === i && !locked;
          return (
            <div key={i} className={`rounded-2xl ring-1 overflow-hidden transition-all ${done ? "ring-emerald-200 bg-emerald-50/30" : "ring-slate-200 bg-white"} ${locked ? "opacity-55" : ""}`}>
              <button disabled={locked} onClick={() => setOpen(isOpen ? -1 : i)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer focus-ring disabled:cursor-not-allowed">
                <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${done ? "bg-emerald-500 text-white" : locked ? "bg-slate-100 text-slate-300" : "bg-violet-50 text-violet-600"}`}>
                  <Icon name={done ? "check" : locked ? "lock" : "book"} size={15} strokeWidth={done ? 2.5 : 2} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">{c.ref}</span>
                    {done && <span className="inline-flex items-center gap-1 h-[17px] px-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold"><Icon name="check" size={9} strokeWidth={3} /> studied</span>}
                  </span>
                  <span className="block text-[13px] font-semibold text-slate-800 tracking-tight leading-snug" style={{ textWrap: "pretty" }}>{c.name}</span>
                </span>
                {!locked && <Icon name="chevronDown" size={16} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />}
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-0.5 space-y-3">
                  {/* Both lines are authored per task in the content seed (asks, why) — they used to
                      be one template sentence for every control, which told the mentee nothing. */}
                  {c.asks && (
                    <p className="text-[12.5px] leading-relaxed text-slate-600 tracking-tight" style={{ textWrap: "pretty" }}>
                      <span className="block font-mono text-[9.5px] uppercase tracking-[0.08em] text-sky-700 mb-0.5">What it asks for · in plain terms</span>
                      <Gloss>{c.asks}</Gloss>
                    </p>
                  )}
                  {/* Study card (form 03): borderless, so the mentee reads it knowing nothing is
                      owed *here* — the comprehension check below is what is owed, and it wears the
                      border. It was violet-tinted, which is the reserved machine hue; this text is
                      authored by the programme, not generated. */}
                  <StudyCard title="Why this matters here">
                    <p><Gloss>{c.why ?? `It is part of what your ${task.deliverable.toLowerCase()} is judged against at ${task.org}.`}</Gloss></p>
                  </StudyCard>
                  <ItemDoc refs={refs} idx={i} openDoc={openDoc} />
                  <MicroCheckBox task={task} taskCode={taskCode} idx={i} passed={done} attempts={p.study[i]?.attempts ?? 0}
                    onPass={() => {
                      patch((n) => { n.study[i] = { passed: true, attempts: n.study[i]?.attempts ?? 0 }; });
                      // Controls unlock in order — auto-open the one this pass just unlocked.
                      setOpen(i + 1 < task.controls.length ? i + 1 : -1);
                    }}
                    onFail={() => patch((n) => { n.study[i] = { passed: false, attempts: (n.study[i]?.attempts ?? 0) + 1 }; })} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] text-slate-400">NIST CSF 2.0 cross-walk</span>
        {task.crosswalk.map((x) => (
          <span key={x.code} title={x.desc} className="inline-flex items-center h-[18px] px-1.5 rounded bg-slate-100 text-slate-600 ring-1 ring-slate-200 text-[10px] font-mono">{x.code}</span>
        ))}
      </div>
      <VerbFooter done={allDone} doneLabel="All controls studied" nextLabel="Continue to Inspect" onNext={() => goVerb("inspect")} hint="Pass every comprehension check to unlock the next stage." />
    </div>
  );
}

function MicroCheckBox({ task, taskCode, idx, passed, attempts, onPass, onFail }: {
  task: RuaTask; taskCode: string; idx: number; passed: boolean; attempts: number; onPass: () => void; onFail: () => void;
}) {
  const item = useMemo(() => microCheck(task, taskCode, idx), [task, taskCode, idx]);
  const [sel, setSel] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "wrong" | "correct">(passed ? "correct" : "idle");
  function submit() {
    if (sel === null) return;
    if (item.options[sel] === item.answer) { setState("correct"); onPass(); }
    else { setState("wrong"); onFail(); }
  }
  return (
    <div className={`rounded-xl ring-1 p-3.5 ${state === "correct" ? "ring-emerald-200 bg-emerald-50/40" : state === "wrong" ? "ring-rose-200 bg-rose-50/40" : "ring-slate-200 bg-slate-50"}`}>
      <div className="flex items-center gap-2 mb-2.5">
        <Icon name="checkSquare" size={13} className="text-slate-400" />
        <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-slate-400">Comprehension check</span>
        {attempts > 0 && state !== "correct" && <span className="text-[10px] text-slate-400 ml-auto tabular-nums">attempt {attempts + 1}</span>}
      </div>
      <p className="text-[12.5px] font-medium text-slate-800 tracking-tight mb-2.5">{item.q}</p>
      <div className="space-y-1.5">
        {item.options.map((o, k) => {
          const chosen = sel === k;
          const show = state === "correct" && o === item.answer;
          return (
            <button key={k} disabled={state === "correct"} onClick={() => setSel(k)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[12px] tracking-tight ring-1 cursor-pointer focus-ring transition-colors disabled:cursor-default ${
                show ? "ring-emerald-300 bg-emerald-50 text-emerald-800"
                : chosen && state === "wrong" ? "ring-rose-300 bg-rose-50 text-rose-800"
                : chosen ? "ring-violet-300 bg-violet-50 text-slate-800" : "ring-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
              <span className={`shrink-0 w-4 h-4 rounded-full ring-1 flex items-center justify-center ${chosen || show ? "bg-violet-600 ring-violet-600" : "ring-slate-300"}`}>{(chosen || show) && <span className="w-1.5 h-1.5 rounded-full bg-white" />}</span>
              <span className="flex-1">{o}</span>
              {show && <Icon name="check" size={14} className="text-emerald-600" />}
            </button>
          );
        })}
      </div>
      {state === "correct"
        ? <div className="mt-2.5 flex items-center gap-1.5 text-[12px] font-medium text-emerald-700"><Icon name="checkCircle" size={14} /> Correct — control marked studied.</div>
        : <div className="mt-2.5 flex items-center gap-2">
            <button onClick={submit} disabled={sel === null} className={`${btnPrimary} h-9 px-4 text-[12px]`}>Check answer</button>
            {state === "wrong" && <span className="text-[12px] text-rose-600 font-medium">Not quite — re-read the intent and try again.</span>}
          </div>}
    </div>
  );
}

/* ================= R2 · Inspect ================= */

const FMT_ICON = { sheet: "table", doc: "file", deck: "clipboard", diagram: "grid" } as const;
const FMT_LABEL = { sheet: "Spreadsheet", doc: "Document", deck: "Slide deck", diagram: "Diagram" } as const;

function InspectPane({ task, taskCode, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const [open, setOpen] = useState<number | null>(task.templates.findIndex((_, i) => !p.inspect[i]));
  const passedCount = task.templates.filter((_, i) => p.inspect[i]).length;
  const allDone = passedCount === task.templates.length;
  return (
    <div>
      <ScreenHead v="R2" name="Inspect" title="Open every provided template"
        subtitle="Prove you know each template's structure and purpose before you use it in anger. Open a card, study its fields, then pass the field-purpose exercise."
        ring={{ value: passedCount / Math.max(1, task.templates.length), label: `${passedCount}/${task.templates.length}` }} />
      <div className="space-y-2.5">
        {task.templates.map((tpl, i) => {
          const done = !!p.inspect[i];
          const isOpen = open === i;
          return (
            <div key={i} className={`rounded-2xl ring-1 overflow-hidden ${done ? "ring-emerald-200 bg-emerald-50/30" : "ring-slate-200 bg-white"}`}>
              <button onClick={() => setOpen(isOpen ? null : i)} className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer focus-ring">
                <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${done ? "bg-emerald-500 text-white" : "bg-violet-50 text-violet-600"}`}><Icon name={FMT_ICON[tpl.fmt] ?? "file"} size={16} /></span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-slate-800 tracking-tight truncate">{tpl.name}</span>
                    {done
                      ? <span className="inline-flex items-center gap-1 h-[17px] px-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold"><Icon name="check" size={9} strokeWidth={3} /> inspected</span>
                      : <span className="inline-flex items-center h-[17px] px-1.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">uninspected</span>}
                  </span>
                  <span className="block text-[11px] text-slate-400 tracking-tight truncate">{FMT_LABEL[tpl.fmt] ?? "Document"} · {tpl.purpose ? tpl.purpose.slice(0, 70) + (tpl.purpose.length > 70 ? "…" : "") : "template"}</span>
                </span>
                <Icon name="chevronDown" size={16} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-3">
                  {tpl.fields.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
                      <div className="flex min-w-max">
                        {tpl.fields.map((f, k) => (
                          <div key={k} className="shrink-0 border-r border-slate-100 last:border-0">
                            <div className="px-3 py-2 bg-slate-50 text-[11px] font-semibold text-slate-600 tracking-tight border-b border-slate-100 whitespace-nowrap">{f}</div>
                            <div className="px-3 py-3 min-w-[90px]"><div className="h-2 rounded bg-slate-100" /></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl ring-1 ring-slate-200 bg-slate-50 px-4 py-3 text-[12.5px] text-slate-600 tracking-tight leading-relaxed" style={{ textWrap: "pretty" }}><Gloss>{tpl.purpose || "Structured document — review its sections before use."}</Gloss></div>
                  )}
                  <ItemDoc refs={refs} idx={i} openDoc={openDoc} />
                  <InspectExerciseBox task={task} taskCode={taskCode} idx={i} passed={done}
                    onPass={() => {
                      patch((n) => { n.inspect[i] = true; });
                      // Advance to the next still-uninspected template (forward first), else collapse.
                      const rest = task.templates.map((_, j) => j).filter((j) => j !== i && !p.inspect[j]);
                      setOpen(rest.find((j) => j > i) ?? rest[0] ?? null);
                    }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <VerbFooter done={allDone} doneLabel="Every template inspected" nextLabel="Continue to Acquire" onNext={() => goVerb("acquire")} hint="Open and pass all templates to continue." />
    </div>
  );
}

function InspectExerciseBox({ task, taskCode, idx, passed, onPass }: { task: RuaTask; taskCode: string; idx: number; passed: boolean; onPass: () => void }) {
  const ex = useMemo(() => inspectExercise(task, taskCode, idx), [task, taskCode, idx]);
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [result, setResult] = useState<"ok" | "bad" | null>(passed ? "ok" : null);
  const [miss, setMiss] = useState<string | null>(null);
  const boxCls = result === "ok" ? "ring-emerald-200 bg-emerald-50/40" : result === "bad" ? "ring-rose-200 bg-rose-50/40" : "ring-slate-200 bg-slate-50";

  if (ex.kind === "columns") {
    const check = () => {
      const m = inspectMiss(ex.picks, ticks);
      setMiss(m);
      if (!m) { setResult("ok"); onPass(); } else setResult("bad");
    };
    return (
      <div className={`rounded-xl ring-1 p-3.5 ${boxCls}`}>
        <div className="flex items-center gap-2 mb-2.5"><Icon name="checkSquare" size={13} className="text-slate-400" /><span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-slate-400">Field-purpose exercise</span></div>
        <p className="text-[12.5px] font-medium text-slate-800 tracking-tight mb-2.5">{ex.prompt}</p>
        <div className="flex flex-wrap gap-2">
          {ex.picks.map((pk, k) => {
            const on = !!ticks[k];
            const reveal = result === "ok";
            return (
              <button key={k} disabled={result === "ok"} onClick={() => setTicks((t) => ({ ...t, [k]: !on }))}
                className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg text-[12px] font-medium tracking-tight ring-1 cursor-pointer focus-ring transition-colors disabled:cursor-default ${
                  reveal && pk.belongs ? "ring-emerald-300 bg-emerald-50 text-emerald-800"
                  : on ? "ring-violet-300 bg-violet-50 text-slate-800" : "ring-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                <span className={`w-4 h-4 rounded ring-1 flex items-center justify-center ${on ? "bg-violet-600 ring-violet-600" : "ring-slate-300"}`}>{on && <Icon name="check" size={11} className="text-white" strokeWidth={3} />}</span>
                {pk.label}
              </button>
            );
          })}
        </div>
        {result === "ok"
          ? <div className="mt-2.5 flex items-center gap-1.5 text-[12px] font-medium text-emerald-700"><Icon name="checkCircle" size={14} /> Right — you&apos;ve mapped the template&apos;s real fields.</div>
          : <div className="mt-2.5 flex items-center gap-2">
              <button onClick={check} className={`${btnPrimary} h-9 px-4 text-[12px]`}>Check selection</button>
              {result === "bad" && miss && <span className="text-[12px] text-rose-600 font-medium">{miss}</span>}
            </div>}
      </div>
    );
  }
  const check = () => {
    if (sel === null) return;
    if (ex.options[sel] === ex.answer) { setResult("ok"); onPass(); } else setResult("bad");
  };
  return (
    <div className={`rounded-xl ring-1 p-3.5 ${boxCls}`}>
      <div className="flex items-center gap-2 mb-2.5"><Icon name="checkSquare" size={13} className="text-slate-400" /><span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-slate-400">Purpose match</span></div>
      <p className="text-[12.5px] font-medium text-slate-800 tracking-tight mb-2.5">{ex.prompt}</p>
      <div className="space-y-1.5">
        {ex.options.map((o, k) => {
          const chosen = sel === k;
          const reveal = result === "ok" && o === ex.answer;
          return (
            <button key={k} disabled={result === "ok"} onClick={() => setSel(k)}
              className={`w-full text-left px-3 py-2 rounded-lg text-[12px] tracking-tight ring-1 cursor-pointer focus-ring disabled:cursor-default ${reveal ? "ring-emerald-300 bg-emerald-50 text-emerald-800" : chosen ? "ring-violet-300 bg-violet-50" : "ring-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{o}</button>
          );
        })}
      </div>
      {result === "ok"
        ? <div className="mt-2.5 flex items-center gap-1.5 text-[12px] font-medium text-emerald-700"><Icon name="checkCircle" size={14} /> Correct.</div>
        : <div className="mt-2.5 flex items-center gap-2">
            <button onClick={check} disabled={sel === null} className={`${btnPrimary} h-9 px-4 text-[12px]`}>Check answer</button>
            {result === "bad" && <span className="text-[12px] text-rose-600 font-medium">That&apos;s another template&apos;s purpose — re-read what this one is for.</span>}
          </div>}
    </div>
  );
}

/* ================= R3 · Acquire ================= */

const ACQ_META = {
  artefact: { icon: "folder", label: "Prior-task artefact", chip: "bg-violet-50 text-violet-700 ring-violet-200" },
  template: { icon: "file", label: "Template pack", chip: "bg-slate-100 text-slate-600 ring-slate-200" },
  access: { icon: "users", label: "Stakeholder access", chip: "bg-amber-50 text-amber-700 ring-amber-200" },
  context: { icon: "globe", label: "Organisation context", chip: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
} as const;

// ponytail: static org profiles from the mockup; orgs outside this map show name-only.
const ORG_PROFILES: Record<string, { ind: string; crit: string; staff: string; sys: string }> = {
  "CloudTech Solutions Enterprise": { ind: "Cloud & managed hosting", crit: "High", staff: "~1,400", sys: "AWS estate · Salesforce · Workday · GitHub Enterprise" },
  "Apex Software Development Group": { ind: "Software product engineering", crit: "High", staff: "~600", sys: "GitHub · CI/CD · Jira · on-prem build servers" },
  "GlobalConnect Customer Solutions": { ind: "Contact-centre / BPO", crit: "Medium", staff: "~2,100", sys: "Genesys · CRM · M365 · workforce mgmt" },
  "Enterprise Shared Services Group": { ind: "Corporate shared services", crit: "Medium", staff: "~900", sys: "SAP · ServiceNow · M365 · shared file store" },
  "LearnTech Educational Solutions": { ind: "EdTech / e-learning", crit: "Medium", staff: "~350", sys: "LMS · student DB · Stripe · AWS" },
  "Metropolitan Research University": { ind: "Higher education & research", crit: "Medium", staff: "~5,000", sys: "SIS · research data stores · VLE · M365" },
  "Strategic Advisory Consultants": { ind: "Management consulting", crit: "Low", staff: "~180", sys: "M365 · client project stores · Salesforce" },
  "American Media Networks Corp": { ind: "Media & broadcasting", crit: "Medium", staff: "~2,800", sys: "MAM · CMS · ad-tech · AWS + on-prem" },
};

function Fact({ k, v }: { k: string; v: string }) {
  return <div className="rounded-lg bg-slate-50 px-2.5 py-2"><div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">{k}</div><div className="text-[12px] font-medium text-slate-700 tracking-tight leading-snug">{v}</div></div>;
}

function AcquirePane({ task, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const prof = ORG_PROFILES[task.org];
  const needCtx = task.acquire.some((a) => a.type === "context");
  const resolved = task.acquire.filter((_, i) => p.acquire[i]).length;
  const allResolved = task.acquire.every((_, i) => p.acquire[i]) && (!needCtx || p.contextAck);

  return (
    <div>
      <ScreenHead v="R3" name="Acquire" title="Retrieve prerequisite inputs & access"
        subtitle="Pull prior-task artefacts, acknowledge the organisation context, and confirm the access this task needs — before any work begins."
        ring={{ value: resolved / Math.max(1, task.acquire.length), label: `${resolved}/${task.acquire.length}` }} />

      <div className="space-y-2.5">
        {task.acquire.map((a, i) => {
          const m = ACQ_META[a.type] ?? ACQ_META.context;
          const done = !!p.acquire[i];
          return (
            // The prerequisite ticket (form 09): dashed, because dashed means "not yet in your
            // possession", and a torn-off stub carrying the only two states there are — held or
            // not. All four subtypes share this one shape; the subtype is a word in the body, not
            // a different silhouette. (No notched edges: the spec's notches are page-ground
            // circles and these tickets sit on a raised pane, where they would read as holes.)
            <div key={i} className={`rounded-md border border-dashed flex items-stretch ${done ? "border-emerald-300 bg-emerald-50/30" : "border-slate-300 bg-white"}`}>
              <div className={`shrink-0 w-[92px] border-r border-dashed flex flex-col items-center justify-center gap-0.5 px-2 py-3 ${done ? "border-emerald-300" : "border-slate-300"}`}>
                <Icon name={done ? "check" : m.icon} size={15} strokeWidth={done ? 2.5 : 2} className={done ? "text-emerald-600" : "text-amber-700"} />
                <b className={`block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${done ? "text-emerald-600" : "text-amber-700"}`}>
                  {done ? "Have it" : "Need it"}
                </b>
                <small className="font-mono text-[9.5px] text-slate-400">ACQ-{String(i + 1).padStart(2, "0")}</small>
              </div>
              <div className="flex-1 min-w-0 px-4 py-3">
                <span className={`inline-flex items-center h-[17px] px-1.5 rounded-full ring-1 text-[10px] font-semibold ${m.chip}`}>{m.label}</span>
                <p className="mt-1 text-[12.5px] text-slate-700 tracking-tight leading-snug" style={{ textWrap: "pretty" }}><Gloss>{a.label}</Gloss></p>
                <div className="mt-1.5"><ItemDoc refs={refs} idx={i} openDoc={openDoc} /></div>
              </div>
              <div className="shrink-0 self-center pr-3">
                {done
                  ? <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-emerald-600">{a.type === "access" ? "confirmed" : a.type === "artefact" ? "retrieved" : a.type === "context" ? "read" : "reviewed"}</span>
                  : <button onClick={() => patch((n) => { n.acquire[i] = true; })}
                      className={`h-8 px-3 rounded-lg text-[12px] font-semibold text-white cursor-pointer focus-ring transition-colors ${a.type === "access" ? "bg-amber-500 hover:bg-amber-600" : "bg-violet-600 hover:bg-violet-700"}`}>
                      {a.type === "access" ? "Confirm availability" : a.type === "artefact" ? "Retrieve" : "Mark reviewed"}
                    </button>}
              </div>
            </div>
          );
        })}
      </div>

      {/* organisation context brief */}
      <div className="mt-4 rounded-2xl ring-1 ring-slate-200 bg-white p-4">
        <div className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-slate-500 mb-2.5">Organisation context</div>
        <div className="flex items-center gap-2.5 mb-3">
          <span className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center"><Icon name="globe" size={18} /></span>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-slate-900 tracking-tight leading-tight">{task.org}</div>
            {prof && <div className="text-[11px] text-slate-400">{prof.ind}</div>}
          </div>
        </div>
        {prof && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <Fact k="Criticality" v={prof.crit} /><Fact k="Headcount" v={prof.staff} />
            <div className="col-span-2"><Fact k="Systems landscape" v={prof.sys} /></div>
          </div>
        )}
        {needCtx ? (
          <button onClick={() => patch((n) => { n.contextAck = true; })} disabled={p.contextAck}
            className={`w-full inline-flex items-center justify-center gap-2 h-9 rounded-lg text-[12.5px] font-semibold cursor-pointer focus-ring transition-colors ${p.contextAck ? "bg-emerald-50 text-emerald-700 cursor-default" : "bg-violet-600 hover:bg-violet-700 text-white"}`}>
            {p.contextAck ? <><Icon name="check" size={14} /> Context acknowledged</> : <>Read &amp; acknowledge</>}
          </button>
        ) : <div className="text-[11px] text-slate-400">No explicit context acknowledgement required for this task.</div>}
      </div>

      <VerbFooter done={allResolved} doneLabel="All prerequisites resolved" nextLabel="Continue to Clarify" onNext={() => goVerb("clarify")} hint="Resolve every checklist item and acknowledge the context." />
    </div>
  );
}

/* ================= R4 · Clarify ================= */

function ClarifyPane({ task, taskCode, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const understood = task.steps.filter((_, i) => p.clarify[i]?.state === "understood").length;
  const openQ = task.steps.filter((_, i) => p.clarify[i]?.state === "query").length;
  const allDone = understood === task.steps.length;
  return (
    <div>
      <ScreenHead v="R4" name="Clarify" title={`Walk the ${task.steps.length} activity steps`}
        subtitle="For each step of the task, either paraphrase it in your own words or raise a query. Every open query must be resolved before the gate."
        ring={{ value: understood / Math.max(1, task.steps.length), label: `${understood}/${task.steps.length}` }} />
      <DocOpenStrip docs={tabRefs(refs)} onOpen={openDoc} tone="violet" label="Task description & activity steps" className="mb-4" />
      {openQ > 0 && (
        <div className="rounded-xl ring-1 ring-amber-200 bg-amber-50 px-4 py-2.5 mb-4 flex items-center gap-2 text-[12.5px] text-amber-800">
          <Icon name="alertTriangle" size={15} /> {openQ} open quer{openQ > 1 ? "ies" : "y"} — resolve to clear the Part D gate.
        </div>
      )}
      <div className="space-y-2.5">
        {task.steps.map((s, i) => (
          <StepRow key={i} step={s} idx={i} rec={p.clarify[i]} patch={patch} refs={refs} openDoc={openDoc} taskCode={taskCode}
            prevDone={i === 0 || p.clarify[i - 1]?.state === "understood"} />
        ))}
      </div>
      <VerbFooter done={allDone} doneLabel="All steps understood" nextLabel="Continue to Confirm" onNext={() => goVerb("confirm")} hint="Mark every step understood — no open queries." />
    </div>
  );
}

function StepRow({ step, idx, rec, patch, prevDone, refs, openDoc, taskCode }: {
  step: { verb: string; text: string }; idx: number; rec: RuaProgress["clarify"][number]; patch: Patch; prevDone: boolean;
  refs: RuaRef[]; openDoc: (d: TaskReference) => void; taskCode: string;
}) {
  const state = rec?.state ?? "pending";
  const [mode, setMode] = useState<"para" | "query" | null>(null);
  const [para, setPara] = useState(rec?.paraphrase ?? "");
  const [grade, setGrade] = useState<CardGrade | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(rec?.query ?? { unclear: "", think: "", checked: [] as string[] });
  const [resolution, setResolution] = useState(rec?.resolution ?? "");
  const scriptedReply = `This step is a “${step.verb}” action — its job is to move you toward the deliverable, not to be an artefact in itself.`;

  /** Layer 1 floor, then the AI mentor — a word count can't tell whether they understood the step. */
  async function judge(text: string): Promise<CardGrade> {
    const pre = preCheck(text, step.text);
    if (pre.length) return fromFloor(pre);
    setBusy(true);
    const ai = await aiCheck({ taskCode, kind: "step", index: idx, text });
    setBusy(false);
    if (ai) return fromAi(ai);
    const h = gradeParaphrase(text, step.text);
    return fromChecks(h.pass, h.reasons);
  }
  async function submitPara() {
    const g = await judge(para);
    setGrade(g);
    if (!g.passed) return;
    patch((n) => { n.clarify[idx] = { state: "understood", paraphrase: para }; });
    setMode(null);
  }
  function raiseQuery() {
    patch((n) => { n.clarify[idx] = { state: "query", query: q }; });
  }
  async function closeQuery() {
    const g = await judge(resolution);
    setGrade(g);
    if (!g.passed) return;
    patch((n) => { n.clarify[idx] = { state: "understood", resolution, wasQueried: true }; });
    setMode(null);
  }
  const done = state === "understood";
  const wellCls = "w-full resize-none rounded-xl bg-white ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-3 py-2.5 text-[12.5px] text-slate-800 outline-none placeholder:text-slate-500";

  return (
    <div className={`rounded-2xl ring-1 overflow-hidden ${done ? "ring-emerald-200 bg-emerald-50/30" : state === "query" ? "ring-amber-200 bg-amber-50/30" : "ring-slate-200 bg-white"} ${!prevDone && !done ? "opacity-70" : ""}`}>
      <div className="flex items-start gap-3 px-4 py-3">
        <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-semibold ${done ? "bg-emerald-500 text-white" : state === "query" ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-500"}`}>
          {done ? <Icon name="check" size={15} strokeWidth={2.5} /> : idx + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-mono text-[10px] font-semibold text-violet-700 bg-violet-50 rounded px-1.5 py-0.5">{step.verb}</span>
            {done && <span className="inline-flex items-center gap-1 h-[17px] px-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold"><Icon name="check" size={9} strokeWidth={3} /> understood</span>}
            {state === "query" && <span className="inline-flex items-center h-[17px] px-1.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">query open</span>}
          </div>
          <p className="text-[12.5px] text-slate-700 tracking-tight leading-snug" style={{ textWrap: "pretty" }}><Gloss>{step.text}</Gloss></p>
          <div className="mt-1.5"><ItemDoc refs={refs} idx={idx} openDoc={openDoc} /></div>

          {/* The dimmed styling implied these were locked, but the buttons still worked — steps are
              walked in order, so an unfinished step above really does hold this one shut. */}
          {mode === null && state === "pending" && (prevDone ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button onClick={() => setMode("para")} className={`${btnPrimary} h-8 px-3 text-[12px]`}><Icon name="check" size={13} /> I understand this step</button>
              <button onClick={() => setMode("query")} className={`${btnGhost} h-8 px-3 text-[12px]`}><Icon name="messageSquare" size={13} /> Raise a query</button>
            </div>
          ) : (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] text-slate-400"><Icon name="lock" size={12} /> Finish the step above first — these are walked in order.</p>
          ))}

          {mode === "para" && (
            <div className="mt-2.5">
              <ExTextarea autoFocus value={para} onChange={(e) => setPara(e.target.value)} rows={2} placeholder="For example: I need to look through the visitor log, find the entries with no sign-out time and write down who should follow them up, so the record is complete before anyone else relies on it." className={wellCls} />
              <div className="mt-1.5 flex items-center gap-2">
                <button onClick={submitPara} disabled={busy} className={`${btnPrimary} h-8 px-3.5 text-[12px]`}>{busy ? "The mentor is reading…" : "Submit paraphrase"}</button>
                <button onClick={() => { setMode(null); setGrade(null); }} className="text-[12px] text-slate-400 hover:text-slate-700 cursor-pointer">Cancel</button>
                <span className="text-[10.5px] text-slate-400 ml-auto tabular-nums">{wordCount(para)} words</span>
              </div>
              {grade && <div className="mt-2"><GradePanel g={grade} /></div>}
            </div>
          )}

          {mode === "query" && state === "pending" && (
            <div className="mt-2.5 space-y-2 rounded-xl bg-white ring-1 ring-slate-200 p-3">
              {([["What is unclear?", "unclear"], ["What I think it means", "think"]] as const).map(([label, key]) => (
                <div key={key}>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400 mb-1">{label}</div>
                  <ExInput value={q[key]} onChange={(e) => setQ({ ...q, [key]: e.target.value })} aria-label={label} placeholder={key === "unclear" ? "e.g. The words you could not place" : "e.g. Your own reading of them"}
                    className="placeholder:text-slate-500 w-full rounded-lg bg-slate-50 ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-2.5 py-2 text-[12.5px] text-slate-800 outline-none" />
                </div>
              ))}
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400 mb-1">What I checked first</div>
                <div className="flex flex-wrap gap-1.5">
                  {["standard text", "template", "task description"].map((c) => {
                    const on = q.checked.includes(c);
                    return <button key={c} onClick={() => setQ({ ...q, checked: on ? q.checked.filter((x) => x !== c) : [...q.checked, c] })}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-medium ring-1 cursor-pointer focus-ring ${on ? "bg-violet-600 text-white ring-violet-600" : "bg-white ring-slate-200 text-slate-500"}`}>{c}</button>;
                  })}
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button onClick={raiseQuery} disabled={!q.unclear.trim()} className={`${btnPrimary} h-8 px-3.5 text-[12px]`}>Raise query</button>
                <button onClick={() => setMode(null)} className="text-[12px] text-slate-400 hover:text-slate-700 cursor-pointer">Cancel</button>
              </div>
            </div>
          )}

          {state === "query" && (
            <div className="mt-2.5 space-y-2">
              <div className="rounded-xl bg-amber-50 ring-1 ring-amber-100 px-3 py-2.5 text-[12px] text-amber-900 leading-relaxed">
                <span className="block text-[9.5px] font-semibold uppercase tracking-[0.12em] text-amber-500 mb-1">Mentor replied</span>
                {scriptedReply} Close the query with a one-line resolution paraphrase.
              </div>
              <ExTextarea autoFocus value={resolution} onChange={(e) => setResolution(e.target.value)} rows={2} placeholder="For example: I now see that I only have to list the missing sign-out times and name who keeps the log. I am not being asked to fix the entries myself or to change how reception works." className={wellCls} />
              <div className="flex items-center gap-2">
                <button onClick={closeQuery} disabled={busy} className={`${btnPrimary} h-8 px-3.5 text-[12px]`}>{busy ? "The mentor is reading…" : "Close query"}</button>
                <span className="text-[10.5px] text-slate-400 ml-auto tabular-nums">{wordCount(resolution)} words</span>
              </div>
              {grade && <GradePanel g={grade} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================= R5 · Confirm ================= */

function Composer({ label, v, on, err, sim }: { label: string; v: string; on: (s: string) => void; err: string | null; sim: number }) {
  const parrot = sim > PARROT;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-[12.5px] font-semibold text-slate-700 tracking-tight">{label}</label>
        <span className={`text-[10px] font-medium tabular-nums ${parrot ? "text-rose-500" : "text-slate-400"}`}>{parrot ? "too close to source" : `${wordCount(v)} words`}</span>
      </div>
      <ExTextarea value={v} onChange={(e) => on(e.target.value)} rows={2} aria-label={label} placeholder="For example: A sign-out check means someone looks at the visitor log before closing and follows up any name with no leaving time, so the building list is right if the alarm sounds overnight."
        className={`placeholder:text-slate-500 w-full resize-none rounded-xl bg-slate-50 ring-1 px-3 py-2.5 text-[12.5px] text-slate-800 outline-none focus:ring-2 ${parrot ? "ring-rose-200 focus:ring-rose-300" : "ring-slate-200 focus:ring-violet-500/40"}`} />
      <div className="mt-1 h-1 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-200 ${parrot ? "bg-rose-400" : "bg-emerald-400"}`} style={{ width: `${Math.min(100, Math.round(sim * 140))}%` }} />
      </div>
      {err && <p className="mt-1 text-[11.5px] text-rose-600">{err}</p>}
    </div>
  );
}

function ConfirmPane({ task, taskCode, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const cf = p.confirm;
  const items = useMemo(() => boundaryItems(task, taskCode), [task, taskCode]);
  const [produce, setProduce] = useState(cf?.produce ?? "");
  const [acceptWhen, setAcceptWhen] = useState(cf?.acceptWhen ?? "");
  const [bnd, setBnd] = useState<Record<number, "in" | "out">>(cf?.boundaries ?? {});
  const [pErr, setPErr] = useState<string | null>(null);
  const [aErr, setAErr] = useState<string | null>(null);
  const [graded, setGraded] = useState<{ ok: boolean; g?: CardGrade } | null>(cf?.accepted ? { ok: true } : null);
  const [busy, setBusy] = useState(false);

  const boundariesDone = items.every((_, i) => bnd[i]);
  const boundariesCorrect = items.every((it, i) => bnd[i] === it.answer);
  const simP = jaccard(new Set(tokenize(produce)), new Set(tokenize(task.acceptance)));
  const simA = jaccard(new Set(tokenize(acceptWhen)), new Set(tokenize(task.acceptance)));

  async function grade() {
    // Layer 1 per field, so the "too short / copied" note lands under the field it belongs to.
    const pe = preCheck(produce, task.acceptance);
    const ae = preCheck(acceptWhen, task.acceptance);
    setPErr(pe.join(" ") || null);
    setAErr(ae.join(" ") || null);
    const scopeGap = boundariesCorrect ? [] : ["Your scope sort has a misclassified item — does it directly produce the deliverable, or merely touch it?"];
    if (pe.length || ae.length) {
      // Both halves can fail at once — report every one, not just the first.
      setGraded({ ok: false, g: fromFloor(["Restatement not yet accepted — see the notes under each field.", ...scopeGap]) });
      return;
    }
    setBusy(true);
    // One call for the pair: the two fields are two halves of the same contract.
    const ai = await aiCheck({ taskCode, kind: "contract", text: produce, text2: acceptWhen });
    setBusy(false);
    const g = ai ? fromAi(ai) : fromChecks(true, []);
    setGraded({ ok: g.passed && boundariesCorrect, g: { ...g, reasons: [...g.reasons, ...scopeGap] } });
  }
  function accept() {
    patch((n) => { n.confirm = { produce, acceptWhen, boundaries: bnd, accepted: true }; });
    setGraded({ ok: true });
  }

  return (
    <div>
      <ScreenHead v="R5" name="Confirm" title="Lock the deliverable contract"
        subtitle="Restate the final deliverable and its acceptance standard in your own words, then sort the scope boundary. This becomes the reference point for grading your finished work." />
      <div className="space-y-4">
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
            <Icon name="file" size={14} className="text-violet-600" />
            <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">Task-defined deliverable · read-only</span>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[14px] font-semibold text-slate-900 tracking-tight mb-1">{task.deliverable}</div>
            <p className="text-[12.5px] text-slate-600 tracking-tight leading-relaxed" style={{ textWrap: "pretty" }}><Gloss>{task.acceptance}</Gloss></p>
            {/* The acceptance spec sits with the contract it specifies, not in a strip above the
                pane — same rule as every other RUA section: one document, at its own question. */}
            <div className="mt-3"><ItemDoc refs={refs} idx={0} openDoc={openDoc} /></div>
          </div>
        </div>

        <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4 space-y-3.5">
          <div className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-slate-500">Restate it in your own words</div>
          <Composer label="In my own words, I will produce…" v={produce} on={setProduce} err={pErr} sim={simP} />
          <Composer label="It will be accepted when…" v={acceptWhen} on={setAcceptWhen} err={aErr} sim={simA} />
          <p className="text-[10.5px] text-slate-400">The similarity meter warns when your restatement copies the source. Say it your way — that&apos;s the point of the gate.</p>
        </div>

        <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
          <div className="flex items-baseline justify-between mb-2.5">
            <div className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-slate-500">Scope boundary — sort each item</div>
            <span className="text-[11px] text-slate-400 tabular-nums">{items.filter((_, i) => bnd[i]).length}/{items.length} sorted</span>
          </div>
          <div className="space-y-2">
            {items.map((it, i) => {
              const choice = bnd[i];
              const reveal = graded?.ok;
              return (
                <div key={i} className="flex items-center gap-3 rounded-xl ring-1 ring-slate-200 bg-slate-50/60 px-3 py-2.5">
                  <span className="flex-1 text-[12px] text-slate-700 tracking-tight leading-snug" style={{ textWrap: "pretty" }}><Gloss>{it.text}</Gloss></span>
                  <div className="shrink-0 flex gap-1">
                    {([["in", "In scope"], ["out", "Out"]] as const).map(([val, lab]) => {
                      const on = choice === val;
                      const correct = reveal && it.answer === val;
                      return <button key={val} onClick={() => setBnd({ ...bnd, [i]: val })} disabled={graded?.ok}
                        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold cursor-pointer focus-ring transition-colors disabled:cursor-default ${correct ? "bg-emerald-500 text-white" : on ? "bg-violet-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-500 hover:bg-slate-100"}`}>{lab}</button>;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {!graded?.ok && (
          <div className="space-y-3">
            <button onClick={grade} disabled={busy || !produce.trim() || !acceptWhen.trim() || !boundariesDone} className={`${btnPrimary} h-10 px-4 text-[12.5px]`}>
              {busy ? "The mentor is reading…" : "Grade restatement"}
            </button>
            {graded?.g && <GradePanel g={graded.g} />}
          </div>
        )}
        {graded?.ok && !cf?.accepted && (
          <div className="rounded-2xl ring-1 ring-emerald-200 bg-emerald-50 p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-emerald-800"><Icon name="checkCircle" size={16} /> Restatement graded — contract ready to accept.</div>
            <button onClick={accept} className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold inline-flex items-center gap-2 cursor-pointer focus-ring"><Icon name="checkSquare" size={14} /> Accept contract</button>
          </div>
        )}
        {cf?.accepted && (
          <div className="rounded-2xl ring-1 ring-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-[12.5px] font-semibold text-emerald-800"><Icon name="checkCircle" size={16} /> Deliverable contract accepted.</div>
        )}
      </div>
      <VerbFooter done={!!cf?.accepted} doneLabel="Contract accepted" nextLabel="Continue to Explain" onNext={() => goVerb("explain")} hint="Grade and accept the deliverable contract to continue." />
    </div>
  );
}

/* ================= R6 · Explain ================= */

function ExplainPane({ task, taskCode, p, patch, goVerb, refs, openDoc }: PaneProps) {
  const total = task.concepts.length;
  const passedCount = task.concepts.filter((_, i) => p.explain[i]?.passed).length;
  // Sequential mastery: the card in hand is the first unmastered concept and stays in hand until it
  // passes. Re-queuing a failed card behind the others let a mentee reach concept 5 with none
  // mastered — and made the "Concept 1 of 5" counter (which counts passes) disagree with the card.
  const idx = task.concepts.findIndex((_, i) => !p.explain[i]?.passed);
  const allDone = idx === -1;

  const [explain, setExplain] = useState("");
  const [example, setExample] = useState("");
  const [result, setResult] = useState<CardGrade | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const concept = task.concepts[idx];
    // Layer 1 first: too short or copied back is objectively true and costs no model call.
    const pre = preCheck(explain, concept);
    let g: CardGrade;
    if (pre.length) {
      g = fromFloor(pre);
    } else {
      setBusy(true);
      const ai = await aiCheck({ taskCode, kind: "explain", index: idx, text: explain, text2: example });
      setBusy(false);
      if (ai) g = fromAi(ai);
      else {
        const h = gradeExplain(explain, example, concept, task.org);
        g = fromChecks(h.pass, h.reasons, EXPLAIN_DIMS.map((label, k) => ({ label, score: h.dims[k], hint: "" })), h.avg);
      }
    }
    setResult(g);
    patch((n) => {
      const attempts = (n.explain[idx]?.attempts ?? 0) + (g.passed ? 0 : 1);
      n.explain[idx] = { passed: g.passed, attempts, score: g.avg ?? 0, explain, example };
    });
  }
  function advance() {
    // On a pass the next card is a fresh sheet; on a fail keep their words so they can revise
    // rather than retype.
    if (result?.passed) { setExplain(""); setExample(""); }
    setResult(null);
  }

  return (
    <div>
      <ScreenHead v="R6" name="Explain" title="Explain every key concept in your own words"
        subtitle="Each card shows the concept title only. Explain it, then ground it in an example from the assigned organisation. The system grades every explanation."
        ring={{ value: passedCount / Math.max(1, total), label: `${passedCount}/${total}` }} />

      {/* mastery track */}
      <div className="flex items-center gap-1.5 mb-4">
        {task.concepts.map((_, i) => {
          const done = p.explain[i]?.passed;
          return <span key={i} className={`h-1.5 flex-1 rounded-full ${done ? "bg-emerald-400" : i === idx ? "bg-violet-500" : "bg-slate-200"}`} />;
        })}
      </div>

      {allDone ? (
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white text-center py-9 px-5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3"><Icon name="lightbulb" size={22} /></div>
          <h4 className="text-[15px] font-semibold text-slate-900 tracking-tight">All {total} concepts mastered</h4>
          <p className="mt-1 text-[12.5px] text-slate-500" style={{ textWrap: "pretty" }}>Part B is complete. Your explanations are stored for the readiness ledger.</p>
        </div>
      ) : (
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white overflow-hidden">
          <div className="px-4 pt-4 pb-3.5 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center h-[17px] px-1.5 rounded-full bg-violet-50 text-violet-700 ring-1 ring-violet-200 text-[10px] font-semibold">Concept {idx + 1} of {total}</span>
              {(p.explain[idx]?.attempts ?? 0) > 0 && <span className="text-[11px] text-amber-600 font-medium">attempt {(p.explain[idx]?.attempts ?? 0) + 1} — this card stays until it passes</span>}
            </div>
            <h4 className="text-[15px] font-semibold text-slate-900 tracking-tight leading-snug" style={{ textWrap: "pretty" }}><Gloss>{task.concepts[idx]}</Gloss></h4>
          </div>
          <div className="px-4 pt-3">
            <ItemDoc refs={refs} idx={idx} openDoc={openDoc} />
          </div>

          {!result ? (
            <div className="px-4 py-3.5 space-y-3">
              {([["Explain the concept", "For example: A closing check is the last walk of the day to see that doors and windows are shut. It matters because an open door overnight is found by nobody until morning, when the harm is already done.", explain, setExplain, 4], [`Give an example from ${task.org.split(/\s+/).slice(0, 2).join(" ")}…`, "For example: At our organisation, the last person on the upper floor walks past both fire doors before leaving and ticks the sheet by the lift, and the facilities lead reads it each Friday.", example, setExample, 2]] as const).map(([label, hint, v, on, rows], k) => (
                <div key={k}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[12.5px] font-semibold text-slate-700 tracking-tight">{label}</label>
                    <span className="text-[10px] text-slate-400 tabular-nums">{wordCount(v)} words</span>
                  </div>
                  <ExTextarea value={v} onChange={(e) => on(e.target.value)} rows={rows} placeholder={hint} aria-label={label}
                    className="w-full resize-none rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-3 py-2.5 text-[12.5px] text-slate-800 outline-none placeholder:text-slate-500" />
                </div>
              ))}
              <div className="flex items-center gap-3 pt-1">
                <button onClick={submit} disabled={busy || !explain.trim() || !example.trim()} className={`${btnPrimary} h-9 px-4 text-[12.5px]`}>
                  <Icon name={busy ? "refresh" : "send"} size={13} className={busy ? "animate-spin" : ""} /> {busy ? "The mentor is reading…" : "Submit for grading"}
                </button>
                <span className="text-[11px] text-slate-400">Graded by the AI mentor. No model answer shown first.</span>
              </div>
            </div>
          ) : (
            <div className="px-4 py-3.5 space-y-3.5">
              <GradePanel g={result} />
              {/* "Model key points" reprinted the concept title verbatim — there is no model answer
                  to show here (the worked reference is released only when a mentee is stuck). */}
              <div className="rounded-xl bg-violet-50/70 p-3">
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-violet-600 mb-1.5">Your explanation</div>
                <p className="text-[12px] text-slate-700 leading-relaxed" style={{ textWrap: "pretty" }}>{explain}</p>
              </div>
              <div className="flex justify-end">
                <button onClick={advance} className={`${btnPrimary} h-9 px-4 text-[12.5px]`}>{result.passed ? "Next concept" : "Revise this answer"} <Icon name="arrowRight" size={13} /></button>
              </div>
            </div>
          )}
        </div>
      )}
      <VerbFooter done={allDone} doneLabel="All concepts mastered" nextLabel="Continue to Answer" onNext={() => goVerb("answer")} hint="Master every concept card to continue." />
    </div>
  );
}

/* ================= R7 · Answer ================= */

function AnswerPane({ task, taskCode, p, patch, goVerb }: PaneProps) {
  const meta = TASK_META[taskCode];
  const N = task.questions.length;
  const [started, setStarted] = useState(false);
  const [qi, setQi] = useState(0);
  const [stage, setStage] = useState<"answer" | "followup" | "scored">("answer");
  const [answer, setAnswer] = useState("");
  const [fu, setFu] = useState("");
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<Record<number, { answer: string; fu: string; outcome: AnswerOutcome; res: CardGrade }>>({});

  async function scoreCurrent() {
    setBusy(true);
    // The examiner grades the answer and its follow-up together, as one response.
    const ai = await aiCheck({ taskCode, kind: "answer", index: qi, text: answer, text2: fu });
    setBusy(false);
    const [outcome, res] = ai
      ? [ai.outcome as AnswerOutcome, fromAi(ai)] as const
      : (() => { const h = gradeAnswer(answer, fu, task); return [h.outcome, fromChecks(h.outcome === "pass", h.reasons)] as const; })();
    setLocal((l) => ({ ...l, [qi]: { answer, fu, outcome, res } }));
    setStage("scored");
  }
  function nextQ() {
    if (qi + 1 < N) { setQi(qi + 1); setStage("answer"); setAnswer(""); setFu(""); }
    else {
      patch((n) => {
        task.questions.forEach((_, i) => { const r = local[i]; if (r) n.answer[i] = { outcome: r.outcome, answer: r.answer, fu: r.fu }; });
        n.answerDone = true;
      });
    }
  }
  function retakeFails() {
    const fails = task.questions.map((_, i) => i).filter((i) => p.answer[i]?.outcome === "fail");
    if (fails.length === 0) return;
    setLocal((l) => { const nl = { ...l }; fails.forEach((i) => delete nl[i]); return nl; });
    patch((n) => { n.answerDone = false; fails.forEach((i) => { n.answer[i] = null; }); });
    setStarted(true); setQi(fails[0]); setStage("answer"); setAnswer(""); setFu("");
  }

  // completed session view
  if (p.answerDone) {
    const fails = task.questions.filter((_, i) => p.answer[i]?.outcome === "fail").length;
    const partials = task.questions.filter((_, i) => p.answer[i]?.outcome === "partial").length;
    const pass = N - fails - partials;
    return (
      <div>
        <ScreenHead v="R7" name="Answer" title="Readiness verification — session complete" />
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
          <div className="flex items-center gap-3.5 mb-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${fails ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"}`}><Icon name={fails ? "refresh" : "checkCircle"} size={24} /></div>
            <div>
              <div className="text-[15px] font-semibold text-slate-900 tracking-tight">{fails ? "Remediation required" : "Session passed"}</div>
              <div className="text-[12px] text-slate-500">{pass} passed · {partials} partial · {fails} fail</div>
            </div>
          </div>
          <div className="space-y-2">
            {task.questions.map((q, i) => {
              const o = p.answer[i]?.outcome;
              return (
                <div key={i} className="flex items-start gap-3 rounded-xl ring-1 ring-slate-200 px-3 py-2.5">
                  <span className={`shrink-0 mt-0.5 w-6 h-6 rounded-md flex items-center justify-center ${o === "pass" ? "bg-emerald-50 text-emerald-600" : o === "partial" ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"}`}>
                    <Icon name={o === "pass" ? "check" : o === "partial" ? "minus" : "x"} size={13} strokeWidth={2.5} />
                  </span>
                  <span className="flex-1 text-[12.5px] text-slate-700 tracking-tight leading-snug">{q}</span>
                  <span className={`shrink-0 text-[10.5px] font-semibold uppercase tracking-wide ${o === "pass" ? "text-emerald-600" : o === "partial" ? "text-amber-600" : "text-rose-600"}`}>{o}</span>
                </div>
              );
            })}
          </div>
          {fails > 0 && (
            <button onClick={retakeFails} className="mt-4 h-9 px-4 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[12.5px] font-semibold inline-flex items-center gap-2 cursor-pointer focus-ring"><Icon name="refresh" size={14} /> Retake failed questions</button>
          )}
        </div>
        <VerbFooter done={fails === 0} doneLabel="Verification passed" nextLabel="Continue to Attest" onNext={() => goVerb("attest")} hint="Clear all failed questions to continue." />
      </div>
    );
  }

  // intro
  if (!started) {
    return (
      <div>
        <ScreenHead v="R7" name="Answer" title="Understanding verification session"
          subtitle="The system administers the verification questions as an adaptive, oral-style examination with follow-up probes. One question at a time · no back-navigation." />
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
          <div className="flex items-start gap-3.5">
            <div className="shrink-0 w-11 h-11 rounded-xl bg-violet-600 text-white flex items-center justify-center"><Icon name="bot" size={20} /></div>
            <div className="flex-1">
              <div className="text-[13.5px] font-semibold text-slate-900 tracking-tight">Examined by {meta?.mentorRole ?? "the AI mentor"}</div>
              {meta?.persona && <div className="text-[12px] text-slate-500 mb-3">Persona: {meta.persona}. Expect one probing follow-up per answer.</div>}
              <ul className="space-y-1.5 mb-4">
                {[`${N} questions, one at a time`, "Free-text answers", "No teaching mid-session — this is examination discipline", "Graded on correctness, reasoning and organisation-fit"].map((t, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12.5px] text-slate-600 tracking-tight"><Icon name="check" size={14} className="text-violet-600 mt-0.5 shrink-0" />{t}</li>
                ))}
              </ul>
              <button onClick={() => setStarted(true)} className={`${btnPrimary} h-10 px-4 text-[13px]`}><Icon name="play" size={14} /> Enter the session room</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // active session
  const rec = local[qi];
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center"><Icon name="bot" size={15} /></span>
          <div>
            <div className="text-[12.5px] font-semibold text-slate-900">Verification session</div>
            {meta && <div className="text-[11px] text-slate-500">{meta.mentorRole} · {meta.persona}</div>}
          </div>
        </div>
        <div className="flex items-center gap-1.5">{task.questions.map((_, i) => (<span key={i} className={`w-2 h-2 rounded-full ${i < qi ? "bg-emerald-400" : i === qi ? "bg-violet-500" : "bg-slate-200"}`} />))}</div>
      </div>
      <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="inline-flex items-center h-[17px] px-1.5 rounded-full bg-violet-50 text-violet-700 ring-1 ring-violet-200 text-[10px] font-semibold">Question {qi + 1} / {N}</span>
          <span className="text-[11px] text-slate-400">no back-navigation</span>
        </div>
        <h4 className="text-[15px] font-semibold text-slate-900 tracking-tight leading-snug mb-4" style={{ textWrap: "pretty" }}><Gloss>{task.questions[qi]}</Gloss></h4>

        {stage === "answer" && (
          <div className="space-y-3">
            <ExTextarea autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} rows={5} placeholder="For example: I would start with the visitor log, because it is checked daily and a gap shows at once. For our organisation that means the reception lead reviews it each evening, and anything missing is raised the next morning." aria-label="Your answer"
              className="w-full resize-none rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-3.5 py-3 text-[13px] text-slate-800 outline-none placeholder:text-slate-500" />
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-[10.5px] text-slate-400 ml-auto tabular-nums">{wordCount(answer)} words</span>
              {/* 8 words is also the server's floor for spending a grading call — keep them equal. */}
              <button onClick={() => setStage("followup")} disabled={wordCount(answer) < 8} className={`${btnPrimary} h-9 px-4 text-[12.5px]`}>Submit answer <Icon name="arrowRight" size={13} /></button>
            </div>
          </div>
        )}

        {stage === "followup" && (
          <div className="space-y-3">
            <div className="rounded-xl bg-violet-50/70 px-3.5 py-3">
              <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-violet-600 mb-1">Follow-up probe</div>
              <p className="text-[12.5px] text-slate-800 tracking-tight leading-relaxed" style={{ textWrap: "pretty" }}><Gloss>{followUp(qi)}</Gloss></p>
            </div>
            <ExTextarea autoFocus value={fu} onChange={(e) => setFu(e.target.value)} rows={3} placeholder="For example: If the reception lead were away, the duty manager would take the check. I would write that cover into the rota, because a control that depends on one person stops when that person does." aria-label="Follow-up response"
              className="w-full resize-none rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-3.5 py-3 text-[13px] text-slate-800 outline-none placeholder:text-slate-500" />
            <div className="flex justify-end"><button onClick={scoreCurrent} disabled={busy} className={`${btnPrimary} h-9 px-4 text-[12.5px]`}>{busy ? "The examiner is reading…" : "Submit & score"}</button></div>
          </div>
        )}

        {stage === "scored" && rec && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center h-[19px] px-2 rounded-full text-[10.5px] font-bold uppercase tracking-wide ${rec.outcome === "pass" ? "bg-emerald-100 text-emerald-700" : rec.outcome === "partial" ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-600"}`}>{rec.outcome}</span>
              <span className="text-[11px] text-slate-400">a partial still counts as answered; a fail must be retaken</span>
            </div>
            <GradePanel g={rec.res} />
            <div className="flex justify-end"><button onClick={nextQ} className={`${btnPrimary} h-9 px-4 text-[12.5px]`}>{qi + 1 < N ? "Next question" : "Finish session"} <Icon name="arrowRight" size={13} /></button></div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ================= R8 · Attest ================= */

const DECISION_META: Record<GateDecision, { label: string; tone: Rag; icon: "rocket" | "flag" | "lock"; head: string; sub: string }> = {
  READY: { label: "READY", tone: "green", icon: "rocket", head: "Step 1 unlocked", sub: "All five readiness criteria are green. Submit this gate for the AI mentor's review to open the task." },
  CONDITIONAL: { label: "CONDITIONAL", tone: "amber", icon: "flag", head: "Step 1 unlocked with watch-items", sub: "Non-critical criteria are amber. The mentor will probe these during the task's Review and Sign-off." },
  NOT_READY: { label: "NOT READY", tone: "red", icon: "lock", head: "Step 1 stays locked", sub: "A critical criterion is red or a query is open. The failing parts re-open for targeted remediation." },
};

function AttestPane({ task, p, patch, ledger }: PaneProps & { ledger: Ledger }) {
  const [sig, setSig] = useState(p.attest?.signature ?? "");
  const decided = p.attest?.decision;
  const anyRed = ledger.criteria.some((c) => c.state === "red") || ledger.openQueries;
  const canRequest = sig.trim().length >= 2 && !anyRed;

  function requestDecision() {
    patch((n) => { n.attest = { signature: sig, decision: ledger.decision, at: new Date().toISOString() }; });
  }

  return (
    <div>
      <ScreenHead v="R8" name="Attest" title="Readiness sign-off gate"
        subtitle="The system evaluates the five criteria from your Parts A–C evidence. Your attestation and the decision are recorded with your submission." />

      <div className="space-y-4">
        {/* readiness ledger */}
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">Readiness ledger · five criteria</span>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">{ledger.criteria.filter((c) => c.state === "green").length}/5 green</span>
          </div>
          <div>
            {ledger.criteria.map((c) => {
              const col = RAG_CLS[c.state];
              return (
                <div key={c.key} className="flex items-start gap-3 px-4 py-3 border-b border-slate-50 last:border-0">
                  <span className={`shrink-0 mt-0.5 flex items-center justify-center w-7 h-7 rounded-lg ${col.chip}`}><span className={`w-2 h-2 rounded-full ${col.dot}`} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-slate-800 tracking-tight leading-snug" style={{ textWrap: "pretty" }}><Gloss>{c.label}</Gloss></span>
                      {c.critical && <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-rose-500 bg-rose-50 rounded px-1 py-0.5">critical</span>}
                    </div>
                    <div className="text-[11px] text-slate-400 tracking-tight mt-0.5 font-mono">{c.ev}</div>
                  </div>
                  <span className={`shrink-0 text-[10.5px] font-semibold uppercase tracking-wide self-center ${col.text}`}>{c.state}</span>
                </div>
              );
            })}
          </div>
        </div>

        {!decided ? (
          <div className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
            <div className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-slate-500 mb-2">Attestation</div>
            <p className="text-[12.5px] text-slate-700 tracking-tight leading-relaxed mb-3" style={{ textWrap: "pretty" }}>
              I have completed the requirement and understanding analysis for <span className="font-semibold">{task.deliverable}</span> at {task.org} and am ready to begin.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Typed-name signature</label>
                <ExInput value={sig} onChange={(e) => setSig(e.target.value)} placeholder="e.g. Alex Morgan"
                  className="placeholder:text-slate-500 mt-1 w-full rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:ring-2 focus:ring-violet-500/40 px-3 py-2.5 text-[13px] text-slate-800 outline-none" />
              </div>
              <button onClick={requestDecision} disabled={!canRequest} className={`${btnPrimary} h-10 px-4 text-[12.5px] shrink-0`}><Icon name="shield" size={14} /> Request gate decision</button>
            </div>
            {anyRed && <p className="mt-2.5 text-[12px] text-rose-600 flex items-center gap-1.5"><Icon name="alertTriangle" size={14} /> {ledger.openQueries ? "Resolve the open Clarify query first." : "Clear the red criterion before requesting a decision."}</p>}
            {!anyRed && ledger.decision !== "READY" && <p className="mt-2.5 text-[12px] text-amber-600 flex items-center gap-1.5"><Icon name="info" size={14} /> Current evidence points to a {ledger.decision === "CONDITIONAL" ? "CONDITIONAL" : "NOT READY"} decision — you may still request it.</p>}
          </div>
        ) : (
          <GateOutcomePanel decision={decided} ledger={ledger} onRerun={() => patch((n) => { n.attest = null; })} />
        )}
      </div>
    </div>
  );
}

function GateOutcomePanel({ decision, ledger, onRerun }: { decision: GateDecision; ledger: Ledger; onRerun: () => void }) {
  const d = DECISION_META[decision];
  const col = RAG_CLS[d.tone];
  return (
    <div className="rounded-2xl overflow-hidden ring-1 ring-slate-200">
      <div className={`px-4 py-4 flex items-start gap-3.5 ${col.chip}`}>
        <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-white ${col.dot}`}><Icon name={d.icon} size={22} /></div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className={`text-[10.5px] font-bold uppercase tracking-[0.14em] ${col.text}`}>Gate decision</span>
            <span className={`text-[10.5px] font-bold uppercase tracking-[0.14em] rounded px-1.5 py-0.5 text-white ${col.dot}`}>{d.label}</span>
          </div>
          <div className="text-[16px] font-semibold text-slate-900 tracking-tight mt-0.5">{d.head}</div>
          <p className="text-[12.5px] text-slate-600 tracking-tight mt-1" style={{ textWrap: "pretty" }}><Gloss>{d.sub}</Gloss></p>
        </div>
      </div>
      {decision !== "READY" && ledger.watch.length > 0 && (
        <div className="px-4 py-3.5 bg-white">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400 mb-2">{decision === "CONDITIONAL" ? "Watch-items the mentor will probe" : "Re-open for remediation"}</div>
          <ul className="space-y-1.5">{ledger.watch.map((w, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-slate-700 tracking-tight"><Icon name={decision === "CONDITIONAL" ? "eye" : "refresh"} size={14} className="mt-0.5 shrink-0 text-slate-400" />{w}</li>)}</ul>
        </div>
      )}
      <div className="px-4 py-3 bg-white border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <span className="text-[12px] text-slate-500 tracking-tight">
          {decision === "NOT_READY" ? "Remediate the failing parts, then re-run the gate." : "Now submit this gate below — the AI mentor grades your evidence and unlocks Step 1."}
        </span>
        <button onClick={onRerun} className={`${btnGhost} h-8 px-3 text-[11.5px]`}><Icon name="refresh" size={13} /> Re-run gate</button>
      </div>
    </div>
  );
}

/* ================= workspace shell ================= */

/** Fetches the task's curriculum bundle (gated, per-task) then renders the gate. */
export function RuaWorkspace(props: WorkspaceProps) {
  const { bundle, loading, error } = useTaskBundle(props.taskCode);
  if (loading) {
    return <GivenNote>Loading the readiness-gate content…</GivenNote>;
  }
  if (error || !bundle?.rua) {
    return <GivenNote>The readiness-gate content for this task hasn&apos;t been published yet.</GivenNote>;
  }
  return <RuaWorkspaceInner {...props} task={bundle.rua} allRefs={bundle.refs ?? []} />;
}

function RuaWorkspaceInner({ task, allRefs, taskCode, value, onChange }: WorkspaceProps & { task: RuaTask; allRefs: RuaRef[] }) {
  const [p, setP] = useState<RuaProgress>(() => {
    const base = task ? emptyProgress(task) : ({} as RuaProgress);
    // restore any previously drafted progress field-by-field
    for (const k of Object.keys(base) as (keyof RuaProgress)[]) {
      const saved = seed<RuaProgress[typeof k] | undefined>(value, k, undefined);
      if (saved !== undefined) (base as unknown as Record<string, unknown>)[k] = saved;
    }
    return base;
  });
  // null = "wherever they left off", resolved from restored progress once the tabs are built below.
  const [tabPick, setTabPick] = useState<string | null>(null);
  const fw = useFloatingDocs();

  const patch: Patch = (mut) => setP((prev) => { const n = JSON.parse(JSON.stringify(prev)) as RuaProgress; mut(n); return n; });

  const ledger = useMemo(() => computeLedger(task, p), [task, p]);
  const decision = p.attest?.decision;
  const objectiveMet = decision === "READY" || decision === "CONDITIONAL";

  useLift({ ...p, objectiveMet } as unknown as Record<string, unknown>, onChange);

  const doneMap: Record<string, boolean> = {
    study: task.controls.every((_, i) => p.study[i]?.passed),
    inspect: task.templates.every((_, i) => p.inspect[i]),
    acquire: task.acquire.every((_, i) => p.acquire[i]) && (!task.acquire.some((a) => a.type === "context") || p.contextAck),
    clarify: task.steps.every((_, i) => p.clarify[i]?.state === "understood"),
    confirm: !!p.confirm?.accepted,
    explain: task.concepts.every((_, i) => p.explain[i]?.passed),
    answer: p.answerDone && !task.questions.some((_, i) => p.answer[i]?.outcome === "fail"),
    attest: !!decision,
  };

  // The eight steps are a pipeline — lockSteps closes every step behind the first unfinished one.
  const tabs: TabDef[] = lockSteps([
    { key: "study", label: "Study", icon: "book", blurb: "Governing controls & cross-walk", done: doneMap.study, group: "A · Requirement Analysis" },
    { key: "inspect", label: "Inspect", icon: "table", blurb: "Every provided template", done: doneMap.inspect },
    { key: "acquire", label: "Acquire", icon: "download", blurb: "Prerequisite inputs & access", done: doneMap.acquire },
    { key: "clarify", label: "Clarify", icon: "messageSquare", blurb: "Walk the activity steps", done: doneMap.clarify },
    { key: "confirm", label: "Confirm", icon: "handshake", blurb: "Lock the deliverable contract", done: doneMap.confirm },
    { key: "explain", label: "Explain", icon: "lightbulb", blurb: "Every concept, in your words", done: doneMap.explain, group: "B · Key Concepts" },
    { key: "answer", label: "Answer", icon: "chat", blurb: "Adaptive readiness Q&A", done: doneMap.answer, group: "C · Understanding Verification" },
    { key: "attest", label: "Attest", icon: "shield", blurb: "Request the gate decision", done: doneMap.attest, group: "D · Readiness Sign-off" },
  ]);
  const doneCount = tabs.filter((t) => t.done).length;
  // Reopening the gate resumes at the first unfinished step, or at Attest once it is all done —
  // see resumeTab. Landing back on Study every time made finished work look lost, even though the
  // draft had restored it.
  const tab = tabPick ?? resumeTab(tabs);
  const paneProps: PaneProps = {
    task, taskCode: taskCode ?? "", p, patch, goVerb: setTabPick,
    refs: allRefs.filter((r) => r.tab === tab), openDoc: fw.open,
  };

  return (
    <div>
      <div className="mb-4">
        <GivenNote>
          A mandatory preparation gate before the task starts. Work the eight steps across four parts —
          every control check, exercise and paraphrase is graded as you go, and the Part D gate decides
          READY / CONDITIONAL / NOT READY from your evidence.
        </GivenNote>
      </div>

      <div className="md:flex md:items-start md:gap-5">
        <TabRail tabs={tabs} active={tab} onSelect={setTabPick} progressLabel={`${doneCount}/${tabs.length} steps complete`} />

        <div className="min-w-0 flex-1 md:border-l md:border-slate-100 md:pl-5 md:min-h-[300px] md:flex md:flex-col [&>*:first-child]:flex-1">
          {tab === "study" && <StudyPane {...paneProps} />}
          {tab === "inspect" && <InspectPane {...paneProps} />}
          {tab === "acquire" && <AcquirePane {...paneProps} />}
          {tab === "clarify" && <ClarifyPane {...paneProps} />}
          {tab === "confirm" && <ConfirmPane {...paneProps} />}
          {tab === "explain" && <ExplainPane {...paneProps} />}
          {tab === "answer" && <AnswerPane {...paneProps} />}
          {tab === "attest" && <AttestPane {...paneProps} ledger={ledger} />}
          <PaneNav tabs={tabs} active={tab} onSelect={setTabPick} />
        </div>
      </div>

      {/* open reference documents float above the desk, draggable */}
      <FloatingDocs docs={fw.docs} onClose={fw.close} onFocus={fw.focus} />
    </div>
  );
}
