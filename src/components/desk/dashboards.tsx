"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { band } from "@/lib/desk/registers";
import { fmtDay } from "@/lib/desk/model";
import { stepKey } from "@/lib/desk/progress";
import {
  APPETITE, DASH_READS, activeAsk, asksOf, foundAsk, lineChecks, lineKey, readKey, RATINGS, STATUSES, WAITING, actions, clauseBars, controlBars, controls, counted, dashById, evidenceSplit, findingBars, group, maturityBars, measures, ratedYet, riskRow, risks, say, supplierBars, toneOf, total, treatedYet,
  type Bar, type DashDef, type Part, type Row,
} from "@/lib/desk/dash";
import { EFFECTS, GAUGES, effectOf, gaugesOf, type Gauge } from "@/lib/desk/dash-effects";
import { Heatmap, Panel, fill, PickMark, RowList, Split, Stack, Target, Tile, Tiles } from "./charts";
import { Ctx, useDesk } from "./desk-context";
import { FloatWindow } from "./float-window";
import { StepChange } from "./step-change";
import { press } from "./ui";

/**
 * One dashboard in its window, under its own name and question (owner, 30 Dec 2026: each its own, opened from the
 * header). `id`: the dashboard asked for.
 */
export function DashWindow({ id, index, onClose, beside }: { id: string; index: number; onClose: () => void; /** A step's window is up: narrower, and it offers no way out of the step. */ beside?: boolean }) {
  const { desk, progress, here, update, frozen } = useDesk();
  const ask = frozen ? null : activeAsk(desk, progress, here);
  const def = dashById(id) ?? dashById("clauses")!;
  const pick = ask?.dash === def.id && here
    ? (mark: string) => update((p) => {
        const k = readKey(here.task, here.n);
        return ask.right(desk, p).includes(mark)
          ? { ...p, acks: { ...p.acks, [k]: [...(p.acks[k] ?? []).filter((x) => x !== ask.id), ask.id] }, answers: { ...p.answers, [`${k}-miss`]: "" } }
          : { ...p, answers: { ...p.answers, [`${k}-miss`]: ask.id } };
      })
    : null;
  // Beside whatever is already open (a register, a step), at the right edge; by itself, the usual place and width.
  const [shared] = useState(() => !!beside || !!document.querySelector(".float-win"));
  const [phone] = useState(() => window.innerWidth < 768);
  const width = beside ? 460 : shared ? 780 : 960;
  const effect = here && effectOf(here.task, here.n);
  // By keyboard: focus goes into the window as it opens, and back to what opened it (or its button in the header) as it closes.
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null, win = body.current?.closest<HTMLElement>(".float-win");
    if (!win) return;
    win.tabIndex = -1;
    win.style.outline = "none";
    win.focus({ preventScroll: true });
    return () => {
      const at = document.activeElement;
      if (at && at !== document.body && !win.contains(at)) return; // the learner is already somewhere else
      const back = from && from !== document.body && from.isConnected ? from : [...document.querySelectorAll<HTMLElement>(`[data-dash="${id}"], [data-dash="menu"]`)].find((x) => x.offsetParent);
      back?.focus({ preventScroll: true });
    };
  }, [id]);
  return (
    <FloatWindow
      title={def.name}
      eyebrow={def.asks}
      leading={<span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[#EEF0FF] text-[#4338CA]"><Icon name={def.icon} size={17} /></span>}
      onClose={onClose}
      index={shared && !phone ? 0 : index} // at the right edge it needs no cascade, and a lower start put it under the toolbar
      width={width}
      left={shared && !phone ? `calc(100vw / var(--app-zoom, 1) - var(--test-dock, 0px) - ${width + 24}px)` : undefined}
      tall={!phone}
    >
      <div ref={body} data-dash-win={def.id} className="@container min-h-full bg-[#F7F8FA]">
        <AskBar def={def} onClose={onClose} />
        {effect && here && GAUGES[effect.gauge].dash === def.id && <div className="px-3 pt-3 @md:px-4 @md:pt-4 print:hidden"><StepChange key={`${here.task}-${here.n}`} task={here.task} n={here.n} where="dash" /></div>}
        <PickMark.Provider value={pick}><div data-dash-print><Dashboard key={def.id} def={def} beside={beside} /></div></PickMark.Provider>
      </div>
    </FloatWindow>
  );
}

/** The step's question, over the dashboard that answers it: the step's own panel may be under this window. */
function AskBar({ def, onClose }: { def: DashDef; onClose: () => void }) {
  const { desk, progress, here, openTool, frozen } = useDesk();
  // A step already done when this window opened asks nothing.
  if (frozen || !here || !DASH_READS[stepKey(here.task, here.n)] || progress.done[stepKey(here.task, here.n)] || progress.submitted[here.task]) return null;
  const ask = activeAsk(desk, progress, here);
  const asks = asksOf(desk, progress, here.task, here.n);
  const last = asks.filter((a) => foundAsk(progress, here.task, here.n, a)).at(-1);
  if (!ask && !last) return null;
  const miss = ask && progress.answers[`${readKey(here.task, here.n)}-miss`] === ask.id;
  return (
    <div data-guide="dash-ask" className="sticky top-0 z-10 grid gap-2 border-b border-[#C7CBF5] bg-[#F7F8FF] px-3 py-2.5 text-[13.5px] leading-snug text-[#111827] @md:px-4 print:hidden">
      {last && !miss && <p role="status" className="flex items-start gap-2 text-[13px] text-[#3F4757]"><Icon name="checkCircle" size={16} className="mt-px shrink-0 text-[#16A34A]" /><span><strong className="font-semibold text-[#14532D]">Found.</strong> {last.why}</span></p>}
      {ask ? (
        <p className="font-semibold"><span className="font-normal text-[#5B6474]">Step {here.n}, question {asks.indexOf(ask) + 1} of {asks.length}{ask.dash === def.id ? "" : `, on the ${dashById(ask.dash)!.name}`}: </span>{ask.ask}<span aria-hidden data-guide="dash-ask-end" className="ml-1 inline-block h-3 w-6" /></p>
      ) : null}
      {ask && ask.dash !== def.id && <button type="button" data-dash={ask.dash} onClick={() => openTool(`dash|${ask.dash}`)} className={`justify-self-start rounded-[10px] bg-[#4338CA] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#3730A3] ${press}`}>Open {dashById(ask.dash)!.name}</button>}
      {!ask && (
        <button type="button" data-guide="dash-back" onClick={onClose} className={`justify-self-start rounded-[10px] bg-[#4338CA] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#3730A3] ${press}`}>Back to step {here.n}</button>
      )}
      {miss && <p role="status" className="text-[13px] text-[#92400E]">Not that one. {ask.hint}</p>}
    </div>
  );
}

/** In the step's panel: the dashboard questions it starts with, what each answer means for the work, and the line written from them. */
export function DashReadWork({ task, n, readOnly }: { task: string; n: number; readOnly?: boolean }) {
  const { desk, progress, update } = useDesk();
  const read = DASH_READS[stepKey(task, n)];
  const asks = asksOf(desk, progress, task, n);
  const found = asks.filter((a) => foundAsk(progress, task, n, a));
  const over = readOnly || !!progress.done[stepKey(task, n)];
  if (!asks.length || (over && !found.length)) return null;
  const next = over ? undefined : asks.find((a) => !found.includes(a));
  const text = progress.answers[lineKey(task, n)] ?? "";
  const checks = read.line ? lineChecks(text, read.line) : [], ok = checks.length > 0 && checks.every((c) => c.ok);
  return (
    <section data-guide="dash-read" aria-label="Read the dashboard first" className="mt-3 grid gap-2">
      <h4 className="text-[14.5px] font-semibold text-[#111827]">Read the dashboard first</h4>
      <p className="text-[13.5px] leading-snug text-[#3F4757]">{read.lead}{next ? " Open the dashboard at the top of this window, where the orange dot marks it, and answer there." : ""}</p>
      <ol data-guide="dash-found" className="grid gap-2">
        {asks.map((a, i) => {
          const done = found.includes(a), on = a === next;
          return (
            <li key={a.id} data-dash-found={done ? a.id : undefined} className={`rounded-[10px] border px-3 py-2.5 ${done ? "border-[#BBF7D0] bg-[#F0FDF4]" : on ? "border-[#C7CBF5] bg-[#F7F8FF]" : "border-[#E9ECF1] bg-white"}`}>
              <p className={`flex items-start gap-2 text-[13.5px] ${done || on ? "font-semibold text-[#111827]" : "text-[#5B6474]"}`}>
                <span className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-[#16A34A] text-white" : on ? "bg-[#4338CA] text-white" : "bg-[#EEF0F4] text-[#5B6474]"}`}>{done ? <Icon name="check" size={11} strokeWidth={3} /> : i + 1}</span>
                <span className="min-w-0">{a.ask}<span className="mt-0.5 block text-[12.5px] font-normal text-[#5B6474]">{dashById(a.dash)!.name}</span></span>
              </p>
              {done && <p className="mt-1.5 pl-7 text-[13px] leading-snug text-[#3F4757]">{a.why}</p>}
            </li>
          );
        })}
      </ol>
      {read.line && !next && (!over || text) && (
        <div data-guide="dash-line" data-ok={ok || undefined} className={`grid gap-1.5 rounded-[10px] border px-3 py-2.5 ${ok ? "border-[#BBF7D0] bg-[#F0FDF4]" : "border-[#C7CBF5] bg-[#F7F8FF]"}`}>
          <label htmlFor="dash-line" className="text-[13.5px] font-semibold leading-snug text-[#111827]">{read.line.ask}</label>
          <textarea id="dash-line" rows={3} readOnly={over} value={text} placeholder="e.g. one or two sentences, with the numbers you found" aria-describedby="dash-line-help" onChange={(e) => update((p) => ({ ...p, answers: { ...p.answers, [lineKey(task, n)]: e.target.value } }))} className="focus-ring w-full resize-y rounded-[8px] border border-[#C9CED8] bg-white px-2.5 py-2 text-[14px] leading-snug text-[#111827] pointer-coarse:text-[16px]" />
          <div id="dash-line-help" className="grid gap-1.5 text-[12.5px] leading-snug text-[#5B6474]">
            <p className="font-semibold text-[#3F4757]">{ok ? "Your line has all it needs" : "Your line is checked for"}</p>
            <ul className="grid gap-1">
              {checks.map((c) => (
                <li key={c.say} data-met={c.ok || undefined} className={`flex items-start gap-1.5 ${c.ok ? "text-[#14532D]" : "text-[#3F4757]"}`}>
                  <span className={`mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full ${c.ok ? "bg-[#16A34A] text-white" : "border-[1.5px] border-[#9CA3AF] bg-white"}`}>{c.ok && <Icon name="check" size={9} strokeWidth={3.5} />}</span>
                  <span><span className="sr-only">{c.ok ? "Done: " : "Still to write: "}</span>{c.say} <span className="text-[#5B6474]">· {c.from} above</span></span>
                </li>
              ))}
            </ul>
            {ok ? <p className="border-t border-[#BBF7D0] pt-1.5"><span className="font-semibold text-[#14532D]">Compare it with this one: </span><span className="text-[#3F4757]">{read.line.model}</span></p> : <p>{read.line.example}</p>}
            <p>{ok ? "Your line is kept with this step, in My Submissions. " : ""}It is not scored.</p>
          </div>
        </div>
      )}
    </section>
  );
}

/** The tasks a dashboard is counted from, each a way back to the work behind it. Beside a step, names only: opening another task would close the step. */
function FilledFrom({ def, beside }: { def: DashDef; beside?: boolean }) {
  const { desk, progress, openTask } = useDesk();
  const done = def.from.filter((t) => progress.submitted[t]);
  if (def.id === "summary" || !done.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-[#5B6474] print:hidden">
      <span className="mr-0.5">Your work behind it:</span>
      {done.map((t) => beside
        ? <span key={t} className="font-semibold text-[#3F4757]">{t}</span>
        : <button key={t} type="button" title={desk.tasks[t].title} aria-label={`Open ${t}, ${desk.tasks[t].title}`} onClick={() => openTask(t, 0)} className={`rounded-[8px] border border-[#C7CBF5] bg-[#F7F8FF] px-2 py-0.5 font-semibold text-[#4338CA] hover:bg-[#EEF0FF] ${press}`}>{t}</button>)}
    </p>
  );
}

/**
 * A dashboard, open from the start (owner, 31 Dec 2026): the office as it stands before the learner's work, then after it.
 * Only completed steps are counted, so a chart never moves under the step in hand (lib/desk/dash.ts `counted`).
 */
function Dashboard({ def, beside }: { def: DashDef; beside?: boolean }) {
  const ctx = useDesk();
  const { desk, progress, frozen } = ctx;
  const drawn = useMemo(() => ({ ...ctx, progress: counted(desk, progress) }), [ctx, desk, progress]);
  const View = VIEWS[def.id], none = def.id !== "summary" && !def.from.some((t) => desk.tasks[t].steps.some((s) => progress.done[stepKey(t, s.n)]) || progress.submitted[t]);
  return (
    <Ctx.Provider value={drawn}>
      <div className="@container grid gap-3 p-3 text-[13.5px] @md:p-4 print:p-0">
        {none && <p data-dash-before className="rounded-[10px] border border-[#C7CBF5] bg-[#F7F8FF] px-3.5 py-2.5 text-[13.5px] leading-snug text-[#3F4757] print:hidden"><strong className="font-semibold text-[#111827]">Before {frozen ? "their" : "your"} work.</strong> This is the office as it stands today. It changes as {frozen ? "they" : "you"} complete the steps of {listOf(def.from)}.</p>}
        <View />
        <FilledFrom def={def} beside={beside} />
        <p className="text-[12.5px] leading-relaxed text-[#5B6474]">Counted from the steps {frozen ? "they" : "you"} have completed, with any worked example rows the tables already hold. Once a check corrects a row, the corrected value counts. Looking at a dashboard is not scored.</p>
      </div>
    </Ctx.Provider>
  );
}
/** "T4.2 and T5.1"; a long list by its ends. */
const listOf = (ts: string[]) => (ts.length > 4 ? `${ts.length} tasks, from ${ts[0]} to ${ts.at(-1)}` : ts.length > 1 ? `${ts.slice(0, -1).join(", ")} and ${ts.at(-1)}` : ts[0]);

const VIEWS: Record<DashDef["id"], () => React.ReactNode> = { risk: RiskDash, controls: ControlsDash, clauses: ClausesDash, suppliers: SuppliersDash, findings: FindingsDash, measures: MeasuresDash, summary: Summary, access: AccessDash,
  policies: () => <GaugeDash dash="policies" />, people: () => <GaugeDash dash="people" />, resilience: () => <GaugeDash dash="resilience" />, obligations: () => <GaugeDash dash="obligations" />, audit: () => <GaugeDash dash="audit" />,
};

/** The tasks that fill a gauge, as a learner meets them. */
const filledBy = (g: Gauge) => [...new Set(Object.entries(EFFECTS).filter(([, e]) => GAUGES[e.gauge] === g).map(([k]) => k.split("-")[0]))].join(", ") || dashById(g.dash)!.from.join(", ");
/** One gauge as a panel of its dashboard: a bar, or, where it counts a single thing, its state in words. */
function GaugePanel({ g }: { g: Gauge }) {
  const { desk, progress } = useDesk();
  const parts = useMemo(() => g.parts(desk, progress), [g, desk, progress]);
  const none = parts.every((p) => p.tone === "todo");
  return (
    <Panel title={g.title} note={`${g.note}${none ? ` You fill this in during ${filledBy(g)}.` : ""}`}>
      {total(parts) === 1
        ? <p className="flex items-center gap-2 text-[15px] font-semibold text-[#111827]"><span aria-hidden className="h-3 w-3 shrink-0 rounded-[3px]" style={fill(parts[0].tone)} />{parts[0].name}</p>
        : <Split title={g.title} parts={parts} unit={g.unit} hint={false} />}
    </Panel>
  );
}
const Gauges = ({ dash }: { dash: DashDef["id"] }) => <>{gaugesOf(dash).map((g) => <GaugePanel key={g.title} g={g} />)}</>;
/** A dashboard made of gauges: what needs attention first, then each gauge. */
function GaugeDash({ dash, children }: { dash: DashDef["id"]; children?: React.ReactNode }) {
  const { desk, progress } = useDesk();
  const act = useMemo(() => gaugesOf(dash).flatMap((g) => g.parts(desk, progress).filter((p) => p.tone === "bad" || p.tone === "warn" || p.tone === "high").map((p) => ({ p, g }))), [dash, desk, progress]);
  return (
    <>
      {act.length > 0 && <Tiles>{act.map(({ p, g }) => <Tile key={g.title + p.name} n={p.rows.length} label={p.name} tone={p.tone} sub={g.title} />)}</Tiles>}
      <Gauges dash={dash} />
      {children}
    </>
  );
}
/** The same twelve lines by system: which system to put right first. */
function AccessDash() {
  const { desk, progress } = useDesk();
  const bars = useMemo(() => {
    const parts = GAUGES.access.parts(desk, progress), name = (r: Row) => r.id.split(/[(.]/)[0].trim();
    return [...new Set(parts.flatMap((p) => p.rows.map(name)))].sort().map((s): Bar => ({ label: s, parts: parts.map((p) => ({ ...p, rows: p.rows.filter((r) => name(r) === s) })).filter((p) => p.rows.length) }));
  }, [desk, progress]);
  return <GaugeDash dash="access"><Panel title="System by system" note="Four roles are checked on each system."><Stack title="Access by system" bars={bars} unit={["role", "roles"]} /></Panel></GaugeDash>;
}
const count = (parts: Part[], name: string) => parts.find((p) => p.name === name)?.rows.length ?? 0;
const sumOf = (bars: Bar[]) => bars.reduce((n, b) => n + total(b.parts), 0);
/** A sentence that starts with a count reads as one: "9 high and 2 low." */
const line = (parts: Part[]) => `${say(parts)}.`;

function useRisks() {
  const { desk, progress } = useDesk();
  return useMemo(() => {
    const rows = (w: "before" | "after") => risks(desk, progress, w).map((r) => ({ ...riskRow(r, w), l: r[w][0], i: r[w][1] }));
    const rated = ratedYet(progress), treated = treatedYet(progress), before = rows("before"), after = rows("after");
    const bars: Bar[] = [{ label: "Before treatment", parts: group(before, RATINGS) }, ...(treated ? [{ label: "After treatment", parts: group(after, RATINGS) }] : [])];
    return { rated, treated, before, after, bars, out: (xs: typeof before) => xs.filter((r) => r.l * r.i > APPETITE).length, mine: before.some((r) => r.mine) };
  }, [desk, progress]);
}
const UNRATED = "Their scores, colours and the office's appetite join once T4.1 step 1 is complete: it sets them.";

function RiskDash() {
  const { progress } = useDesk();
  const { rated, treated, before, after, bars, out, mine } = useRisks();
  // After treatment is what is shown first once the treatment plan is handed in; before that, the steps ask about both.
  const [when, setWhen] = useState<"before" | "after">(treated && progress.submitted["T5.1"] ? "after" : "before");
  const rows = when === "before" ? before : after, now = bars[treated ? 1 : 0].parts;
  return (
    <>
      <Tiles>
        <Tile n={before.length} label="Risks in the register" sub={mine ? `${before.filter((r) => r.mine).length} of them written by you` : "Yours join as you score them in T4.2"} />
        {rated && <Tile n={treated ? `${out(before)} to ${out(after)}` : out(before)} label="Above the appetite" sub={`Before${treated ? " and after" : ""} treatment; the appetite is ${APPETITE}`} />}
        {rated && <Tile n={count(now, "Critical") + count(now, "High")} label={treated ? "Still High or Critical" : "High or Critical"} sub={treated ? "After treatment" : "Before treatment"} tone="bad" />}
      </Tiles>
      <Panel
        title="Where the risks sit"
        note={rated ? `${when === "before" ? "Before" : "After"} treatment: ${line(bars[when === "before" ? 0 : 1].parts)} Squares above the heavy line score more than ${APPETITE}, the office's appetite, so those risks are treated.${treated ? "" : " After treatment shows here once T4.2 step 5 is complete."}` : `Before treatment, each risk by its likelihood and impact. ${UNRATED}`}
        right={treated && (
          <div role="group" aria-label="Scores to show" className="flex rounded-[10px] border border-[#DDE1E8] bg-[#F7F8FA] p-0.5">
            {(["before", "after"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={when === w} onClick={() => setWhen(w)} className={`rounded-[8px] px-2.5 py-1 text-[12.5px] font-semibold ${press} ${when === w ? "bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.12)]" : "text-[#5B6474] hover:text-[#111827]"}`}>{w === "before" ? "Before treatment" : "After treatment"}</button>
            ))}
          </div>
        )}
      >
        <Heatmap key={when} when={when} rows={rows} bandOf={band} toneOf={toneOf} limit={APPETITE} scales={{ l: "Likelihood", i: "Impact" }} rated={rated} />
      </Panel>
      {treated && (
        <Panel title="What treatment changes" note="The same risks, scored before and after their treatment plans.">
          <Stack title="Risks by rating" bars={bars} unit={["risk", "risks"]} />
        </Panel>
      )}
      <Gauges dash="risk" />
    </>
  );
}

function useControls() {
  const { desk, progress } = useDesk();
  return useMemo(() => {
    const cs = controls(desk, progress);
    const bars = controlBars(cs);
    const all = STATUSES.map((s) => ({ s, n: bars.reduce((n, b) => n + count(b.parts, s), 0) }));
    return { cs, bars, all, rated: cs.filter((c) => c.status !== WAITING).length, ev: evidenceSplit(cs), n: (s: string) => all.find((x) => x.s === s)!.n };
  }, [desk, progress]);
}

function ControlsDash() {
  const { progress } = useDesk();
  const { cs, bars, rated, ev, n } = useControls();
  const [none, setNone] = useState(false);
  return (
    <>
      <Tiles>
        <Tile n={n("Implemented")} label="Implemented" tone="good" />
        <Tile n={n("Partially implemented")} label="Partially implemented" tone="warn" />
        <Tile n={n("Not implemented")} label="Not implemented" tone="bad" />
        <Tile n={cs.length - rated} label="Not reached yet" tone="todo" sub={`${rated === cs.length ? "You have rated all 93" : `You have rated ${rated} of ${cs.length}`}${n("Not applicable") ? `, ${n("Not applicable")} as not applicable` : ""}`} />
      </Tiles>
      <Panel title="Controls by theme" note={`The ${cs.length} controls of Annex A, in its four themes. Each sprint adds its controls as you rate them.`}>
        <Stack title="Controls by theme and status" bars={bars} unit={["control", "controls"]} />
      </Panel>
      <Panel title="Maturity, sprint by sprint" note="The level you recorded for each control. Level 1 is the least mature.">
        <Stack title="Controls by sprint and maturity level" bars={maturityBars(cs)} unit={["control", "controls"]} list={!!progress.submitted["T11.1"]} />
        {!progress.submitted["T11.1"] && <p className="mt-1 text-[12.5px] text-[#5B6474]">The controls behind each level can be listed after you submit T11.1, which asks you to find the lowest ones.</p>}
      </Panel>
      <Panel
        title="Evidence"
        note={`${ev.with.length} of the ${ev.with.length + ev.without.length} controls you have rated name a file as evidence.${ev.without.length ? ` ${ev.without.length} ${ev.without.length === 1 ? "does" : "do"} not.` : ""}`}
      >
        {ev.without.length > 0 && !none && <button type="button" onClick={() => setNone(true)} className={`rounded-[10px] border border-[#C7CBF5] bg-[#F7F8FF] px-3 py-1.5 text-[13px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] ${press}`}>List the controls without evidence</button>}
        {none && <RowList title={`${ev.without.length} without evidence`} rows={ev.without} onClear={() => setNone(false)} />}
      </Panel>
      <Gauges dash="controls" />
    </>
  );
}

function useClauses() {
  const { desk, progress } = useDesk();
  return useMemo(() => { const c = clauseBars(desk, progress); return { ...c, all: group(c.status.flatMap((b) => b.parts.flatMap((p) => p.rows)), ["Fully met", "Partially met", "Not met", "Not filled in yet"]) }; }, [desk, progress]);
}
function ClausesDash() {
  const { desk, progress } = useDesk();
  const { status, level, all } = useClauses();
  return (
    <>
      <Tiles>
        <Tile n={count(all, "Fully met")} label="Fully met" tone="good" />
        <Tile n={count(all, "Partially met")} label="Partially met" tone="warn" />
        <Tile n={count(all, "Not met")} label="Not met" tone="bad" />
        {count(all, "Not filled in yet") > 0 && <Tile n={count(all, "Not filled in yet")} label="Not filled in yet" tone="todo" />}
      </Tiles>
      <Panel title="Requirements by clause" note={`${total(all)} requirements of clauses 4 to 10, as you find them in Week 2.`}><Stack title="Requirements by clause and status" bars={status} unit={["requirement", "requirements"]} /></Panel>
      <Panel title="Maturity" note={level.length ? line(level) : undefined}><Split title="All clauses" parts={level.length ? level : GAUGES["clause-level"].parts(desk, progress)} unit={["requirement", "requirements"]} /></Panel>
      <Gauges dash="clauses" />
    </>
  );
}

function SuppliersDash() {
  const { desk, progress } = useDesk();
  const bars = useMemo(() => supplierBars(desk, progress), [desk, progress]);
  const missing = bars.map((b) => ({ s: b.label, n: count(b.parts, "Missing") + count(b.parts, "Falls short") }));
  return (
    <>
      {bars.length > 0 && <Tiles>{missing.map((m) => <Tile key={m.s} n={m.n} label={`${m.s}: clauses to fix`} sub="Falls short or missing" />)}</Tiles>}
      {!bars.length ? <GaugePanel g={GAUGES["supplier-clauses"]} /> : <Panel title="Contract clauses by supplier" note="Eight clauses are checked in each contract. Falls short means the clause is there but does not ask for enough."><Stack title="Contract clauses by supplier" bars={bars} unit={["clause", "clauses"]} /></Panel>}
      <Gauges dash="suppliers" />
    </>
  );
}

function FindingsDash() {
  const { desk, progress } = useDesk();
  const bars = useMemo(() => findingBars(desk, progress), [desk, progress]);
  return (
    <>
      <Panel title="What your tests and reviews found" note={`${sumOf(bars)} results so far. Green passed; yellow and red need work. NC is a nonconformity, OFI an opportunity for improvement.`}><Stack title="Results by test" bars={bars} unit={["result", "results"]} /></Panel>
      <Actions />
      <Gauges dash="findings" />
    </>
  );
}
/** Where each action stands, all of them or one owner's. */
function Actions({ hint }: { hint?: boolean }) {
  const { desk, progress } = useDesk();
  const all = useMemo(() => actions(desk, progress), [desk, progress]);
  const [who, setWho] = useState("");
  const owners = [...new Set(all.flatMap((p) => p.rows.map((r) => r.meta!)))].filter(Boolean).sort();
  const parts = all.map((p) => ({ ...p, rows: p.rows.filter((r) => !who || r.meta === who) })).filter((p) => p.rows.length);
  if (!all.length) return <GaugePanel g={GAUGES.actions} />;
  return (
    <Panel
      title="Actions"
      note={who ? `${who}: ${line(parts)}` : line(parts)}
      right={
        <label className="flex max-w-full items-center gap-2 text-[12.5px] text-[#3F4757] print:hidden">
          Owner
          <select value={who} onChange={(e) => setWho(e.target.value)} className="focus-ring min-w-0 max-w-[220px] rounded-[10px] border border-[#DDE1E8] bg-white px-2 py-1 text-[13px] text-[#111827]">
            <option value="">Everyone</option>
            {owners.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      }
    >
      <Split key={who} title={who || "All actions"} parts={parts} unit={["action", "actions"]} hint={hint} />
    </Panel>
  );
}

function MeasuresDash() {
  const { desk, progress } = useDesk();
  const ms = useMemo(() => measures(desk, progress), [desk, progress]);
  const by = group(ms.map((m): Row => ({ id: m.control, title: m.name, status: m.status, tone: toneOf(m.status) })), ["Green", "Amber", "Red"]);
  if (!ms.length) return <><GaugePanel g={GAUGES["measure-status"]} /><Gauges dash="measures" /></>;
  return (
    <>
      <Tiles>{["Green", "Amber", "Red"].map((s) => <Tile key={s} n={count(by, s)} label={s} tone={toneOf(s)} sub={{ Green: "At or above target", Amber: "Between threshold and target", Red: "Below the threshold" }[s]} />)}</Tiles>
      <Panel title="Your five measures against their targets" note="Values at 30 November 2026, from your measure cards."><MeasureList todo /></Panel>
      <Gauges dash="measures" />
    </>
  );
}
function MeasureList({ todo }: { todo?: boolean }) {
  const { desk, progress } = useDesk();
  return <div>{measures(desk, progress).map((m) => <Target key={m.control} label={m.control} sub={m.name} value={m.value} target={m.target} floor={m.floor} status={m.status} tone={toneOf(m.status)} todo={todo ? m.todo : undefined} />)}</div>;
}

/** The programme on one page, for the management review: every dashboard's result, and a print of it. */
function Summary() {
  const { desk, progress } = useDesk();
  const { rated: scored, treated, before, after, bars: riskBars, out } = useRisks();
  const suppliers = supplierBars(desk, progress), tests = findingBars(desk, progress), kpis = measures(desk, progress).length;
  const { cs, bars, rated: ratedControls, n } = useControls();
  const { all, status } = useClauses();
  const acts = actions(desk, progress);
  const overdue = acts.find((p) => p.name === "Overdue");
  // The window is a layer over the app: while it prints, everything else on the page is left out (globals.css data-print).
  const print = () => {
    const el = document.documentElement;
    el.dataset.print = "dash";
    window.addEventListener("afterprint", () => delete el.dataset.print, { once: true });
    window.print();
  };
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] font-semibold leading-tight text-[#111827] [text-wrap:balance]">Security programme summary</h2>
          <p className="mt-1 text-[13.5px] text-[#3F4757]">{desk.orgs.A.name}, {fmtDay(new Date())}</p>
        </div>
        <button type="button" onClick={print} className={`flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#4338CA] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#3730A3] print:hidden ${press}`}><Icon name="receipt" size={14} />Print or save as PDF</button>
      </header>
      <Tiles>
        {!scored ? <Tile n={before.length} label="Risks in the register" sub="Not rated yet" /> : treated ? <Tile n={out(after)} label="Risks still above the appetite" sub={`of ${after.length}, after treatment`} /> : <Tile n={out(before)} label="Risks above the appetite" sub={`of ${before.length}, before treatment`} />}
        <Tile n={n("Implemented")} label="Controls implemented" sub={`of ${cs.length}`} />
        <Tile n={count(all, "Fully met")} label="Clause requirements fully met" sub={`of ${total(all)}`} />
        <Tile n={acts.length ? (overdue?.rows.length ?? 0) : "Not yet"} label="Actions overdue" sub={acts.length ? `of ${total(acts)}` : "Counted once you work on T12.1"} />
      </Tiles>
      <div className="gap-3 @3xl:columns-2 print:columns-2 [&>*:not(:last-child)]:mb-3">
        <Panel title="Risks" note={scored ? `${treated ? "After" : "Before"} treatment: ${line(riskBars[treated ? 1 : 0].parts)}` : `${before.length} risks. ${UNRATED}`}>{scored && <Stack title="Risks by rating" bars={riskBars} unit={["risk", "risks"]} />}</Panel>
        <Panel title="Controls" note={ratedControls ? `${n("Partially implemented")} controls are partly in place and ${n("Not implemented")} not at all.` : "None rated yet: the first sprint is in T3.2."}><Stack hint={false} title="Controls by theme" bars={bars} unit={["control", "controls"]} /></Panel>
        <Panel title="Clauses 4 to 10" note={line(all)}><Stack hint={false} title="Requirements by clause" bars={status} unit={["requirement", "requirements"]} /></Panel>
        <Panel title="Suppliers" note={suppliers.length ? "Clauses in each supplier's contract." : "Not checked yet: that is T7.2."}>{suppliers.length > 0 && <Stack hint={false} title="Contract clauses by supplier" bars={suppliers} unit={["clause", "clauses"]} />}</Panel>
        <Panel title="Tests and reviews" note="What each one found."><Stack hint={false} title="Results by test" bars={tests} unit={["result", "results"]} /></Panel>
        <Panel title="Measures" note={kpis ? "Values at 30 November 2026." : "Not measured yet: that is T11.1."}>{kpis > 0 && <MeasureList />}</Panel>
      </div>
      <Actions hint={false} />
      {overdue && (
        <Panel title="Overdue actions" note="For management to decide on first.">
          <ul className="divide-y divide-[#E9ECF1] text-[13px] leading-snug text-[#3F4757]">{overdue.rows.map((r) => <li key={r.id} className="py-2 first:pt-0 last:pb-0"><span className="font-semibold tabular-nums text-[#111827]">{r.id}</span> {r.title}<span className="block text-[12.5px] text-[#5B6474]">{r.meta}</span></li>)}</ul>
        </Panel>
      )}
    </>
  );
}
