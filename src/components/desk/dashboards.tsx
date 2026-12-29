"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { band } from "@/lib/desk/registers";
import { fmtDay } from "@/lib/desk/model";
import {
  APPETITE, DASHES, RATINGS, STATUSES, WAITING, actions, clauseBars, controlBars, controls, dashById, dashOpen, dashWhen, evidenceSplit, findingBars, group, maturityBars, measures, riskRow, risks, say, supplierBars, toneOf, total,
  type Bar, type DashDef, type Part, type Row,
} from "@/lib/desk/dash";
import { Heatmap, Panel, RowList, Split, Stack, Target, Tile, Tiles } from "./charts";
import { useDesk } from "./desk-context";
import { FloatWindow } from "./float-window";
import { press } from "./ui";

const LIST = Object.values(DASHES);

/**
 * The Dashboards tool: every dashboard in one window, listed beside the one being read (owner, 29 Dec 2026: one place,
 * not a second tab in seven tools). A closed one stays in the list with a lock, so the learner sees what is coming.
 * `id` "*": the management summary once it is open, else the first dashboard that is, else the first to open.
 */
export function DashWindow({ id, index, onClose, beside }: { id: string; index: number; onClose: () => void; /** A step's window is up: narrower, and it offers no way out of the step. */ beside?: boolean }) {
  const { progress, openTool } = useDesk();
  const def = dashById(id) ?? LIST.find((d) => dashOpen(progress, d)) ?? dashById("clauses")!;
  // Beside whatever is already open (a register, a step), at the right edge; by itself, the usual place and width.
  const [shared] = useState(() => !!beside || !!document.querySelector(".float-win"));
  const [phone] = useState(() => window.innerWidth < 768);
  const width = beside ? 460 : shared ? 780 : 1040;
  return (
    <FloatWindow
      title="Dashboards"
      eyebrow="Counted from the tables you submit"
      leading={<span className="grid h-7 w-7 place-items-center rounded bg-[#111827] text-white"><Icon name="chart" size={14} /></span>}
      onClose={onClose}
      index={shared && !phone ? 0 : index} // at the right edge it needs no cascade, and a lower start put it under the toolbar
      width={width}
      left={shared && !phone ? `calc(100vw / var(--app-zoom, 1) - var(--test-dock, 0px) - ${width + 24}px)` : undefined}
      tall={!phone && !beside}
    >
      <div className="@container flex min-h-full flex-col bg-[#F7F8FA]">
        <div className="flex-1 @2xl:grid @2xl:grid-cols-[208px_minmax(0,1fr)] print:!block">
          <nav aria-label="Dashboards" className="hidden border-r border-[#E9ECF1] bg-white p-2 @2xl:block print:hidden">
            <ul className="sticky top-2 grid gap-0.5">
              {LIST.map((d) => {
                const open = dashOpen(progress, d), on = d.id === def.id;
                return (
                  <li key={d.id}>
                    <button type="button" aria-current={on || undefined} onClick={() => openTool(`dash|${d.id}`)} className={`flex w-full items-start gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13.5px] ${press} ${on ? "bg-[#EEF0FF] font-semibold text-[#4338CA]" : "text-[#3F4757] hover:bg-[#F3F4F7] hover:text-[#111827]"}`}>
                      <Icon name={open ? "chart" : "lock"} size={14} className="mt-[3px] shrink-0" />
                      <span className="min-w-0">
                        {d.name}
                        {!open && <span className="block text-[12px] font-normal leading-snug text-[#5B6474]">Opens {dashWhen(d)}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <label className="flex items-center gap-2 border-b border-[#E9ECF1] bg-white px-3 py-2 text-[13px] text-[#3F4757] @2xl:hidden print:hidden">
            Show
            <select value={def.id} onChange={(e) => openTool(`dash|${e.target.value}`)} className="focus-ring h-9 min-w-0 flex-1 rounded-[10px] border border-[#DDE1E8] bg-white px-2 text-[14px] font-semibold text-[#111827]">
              {LIST.map((d) => <option key={d.id} value={d.id}>{d.name}{dashOpen(progress, d) ? "" : " (locked)"}</option>)}
            </select>
          </label>
          <div data-dash-print className="min-w-0"><Dashboard key={def.id} def={def} beside={beside} /></div>
        </div>
      </div>
    </FloatWindow>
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

/** A dashboard, or, until it is safe to show one, what it will show and when it opens (lib/desk/dash.ts). */
function Dashboard({ def, beside }: { def: DashDef; beside?: boolean }) {
  const { progress } = useDesk();
  if (!dashOpen(progress, def))
    return (
      <div className="p-4">
        <div className="rounded-[14px] border border-dashed border-[#C9CED8] bg-white px-5 py-6">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-[#111827]"><Icon name="lock" size={16} className="text-[#5B6474]" />{def.name}</p>
          <p className="mt-2 max-w-[60ch] text-[14px] leading-relaxed text-[#3F4757]">Opens {dashWhen(def)}. It shows {def.shows}, drawn from your own tables.</p>
          <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-[#5B6474]">It stays closed until then because the chart would answer one of the steps for you.</p>
        </div>
      </div>
    );
  const View = VIEWS[def.id];
  return (
    <div className="@container grid gap-3 p-3 text-[13.5px] @md:p-4 print:p-0">
      {def.id !== "summary" && <h2 className="text-[17px] font-semibold leading-tight text-[#111827]">{def.name}</h2>}
      <View />
      <FilledFrom def={def} beside={beside} />
      <p className="text-[12.5px] leading-relaxed text-[#5B6474]">Counted from the tables you have submitted. Where a check corrected a row, the corrected value counts. Looking at a dashboard is not scored.</p>
    </div>
  );
}

const VIEWS: Record<DashDef["id"], () => React.ReactNode> = { risk: RiskDash, controls: ControlsDash, clauses: ClausesDash, suppliers: SuppliersDash, findings: FindingsDash, measures: MeasuresDash, summary: Summary };
const count = (parts: Part[], name: string) => parts.find((p) => p.name === name)?.rows.length ?? 0;
const sumOf = (bars: Bar[]) => bars.reduce((n, b) => n + total(b.parts), 0);
/** A sentence that starts with a count reads as one: "9 high and 2 low." */
const line = (parts: Part[]) => `${say(parts)}.`;

function useRisks() {
  const { desk, progress } = useDesk();
  return useMemo(() => {
    const rs = risks(desk, progress);
    const rows = (w: "before" | "after") => rs.map((r) => ({ ...riskRow(r, w), l: r[w][0], i: r[w][1] }));
    const [before, after] = [rows("before"), rows("after")];
    const bars: Bar[] = [{ label: "Before treatment", parts: group(before, RATINGS) }, { label: "After treatment", parts: group(after, RATINGS) }];
    return { before, after, bars, out: (xs: typeof before) => xs.filter((r) => r.l * r.i > APPETITE).length, mine: rs.some((r) => r.mine) };
  }, [desk, progress]);
}

function RiskDash() {
  const { before, after, bars, out, mine } = useRisks();
  const [when, setWhen] = useState<"before" | "after">("before");
  const rows = when === "before" ? before : after;
  return (
    <>
      <Tiles>
        <Tile n={before.length} label="Risks in the register" sub={mine ? "3 of them written by you" : "Yours join after you submit T4.2"} />
        <Tile n={`${out(before)} to ${out(after)}`} label="Above the appetite" sub={`Before and after treatment; the appetite is ${APPETITE}`} />
        <Tile n={count(bars[1].parts, "Critical") + count(bars[1].parts, "High")} label="Still High or Critical" sub="After treatment" tone="bad" />
      </Tiles>
      <Panel
        title="Where the risks sit"
        note={`${when === "before" ? "Before" : "After"} treatment: ${line(bars[when === "before" ? 0 : 1].parts)} Squares above the heavy line score more than ${APPETITE}, the office's appetite, so those risks are treated.`}
        right={
          <div role="group" aria-label="Scores to show" className="flex rounded-[10px] border border-[#DDE1E8] bg-[#F7F8FA] p-0.5">
            {(["before", "after"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={when === w} onClick={() => setWhen(w)} className={`rounded-[8px] px-2.5 py-1 text-[12.5px] font-semibold ${press} ${when === w ? "bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.12)]" : "text-[#5B6474] hover:text-[#111827]"}`}>{w === "before" ? "Before treatment" : "After treatment"}</button>
            ))}
          </div>
        }
      >
        <Heatmap key={when} rows={rows} bandOf={band} toneOf={toneOf} limit={APPETITE} scales={{ l: "Likelihood", i: "Impact" }} />
      </Panel>
      <Panel title="What treatment changes" note="The same risks, scored before and after their treatment plans.">
        <Stack title="Risks by rating" bars={bars} unit={["risk", "risks"]} />
      </Panel>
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
        <Tile n={cs.length - rated} label="Not reached yet" tone="none" sub={rated === cs.length ? "You have rated all 93" : `You have rated ${rated} of ${cs.length}`} />
      </Tiles>
      <Panel title="Controls by theme" note={`The ${cs.length} controls of Annex A, in its four themes. Each sprint you submit adds its controls.`}>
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
    </>
  );
}

function useClauses() {
  const { desk, progress } = useDesk();
  return useMemo(() => { const c = clauseBars(desk, progress); return { ...c, all: group(c.status.flatMap((b) => b.parts.flatMap((p) => p.rows)), ["Fully met", "Partially met", "Not met"]) }; }, [desk, progress]);
}
function ClausesDash() {
  const { status, level, all } = useClauses();
  return (
    <>
      <Tiles>
        <Tile n={count(all, "Fully met")} label="Fully met" tone="good" />
        <Tile n={count(all, "Partially met")} label="Partially met" tone="warn" />
        <Tile n={count(all, "Not met")} label="Not met" tone="bad" />
      </Tiles>
      <Panel title="Requirements by clause" note={`${total(all)} requirements of clauses 4 to 10, as you found them in Week 2.`}><Stack title="Requirements by clause and status" bars={status} unit={["requirement", "requirements"]} /></Panel>
      <Panel title="Maturity" note={line(level)}><Split title="All clauses" parts={level} unit={["requirement", "requirements"]} /></Panel>
    </>
  );
}

function SuppliersDash() {
  const { desk, progress } = useDesk();
  const bars = useMemo(() => supplierBars(desk, progress), [desk, progress]);
  const missing = bars.map((b) => ({ s: b.label, n: count(b.parts, "Missing") + count(b.parts, "Falls short") }));
  return (
    <>
      <Tiles>{missing.map((m) => <Tile key={m.s} n={m.n} label={`${m.s}: clauses to fix`} sub="Falls short or missing" />)}</Tiles>
      <Panel title="Contract clauses by supplier" note="Eight clauses are checked in each contract. Falls short means the clause is there but does not ask for enough."><Stack title="Contract clauses by supplier" bars={bars} unit={["clause", "clauses"]} /></Panel>
    </>
  );
}

function FindingsDash() {
  const { desk, progress } = useDesk();
  const bars = useMemo(() => findingBars(desk, progress), [desk, progress]);
  return (
    <>
      <Panel title="What your tests and reviews found" note={`${sumOf(bars)} results so far. Green passed; amber and red need work. NC is a nonconformity, OFI an opportunity for improvement.`}><Stack title="Results by test" bars={bars} unit={["result", "results"]} /></Panel>
      <Actions />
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
  if (!all.length) return <Panel title="Actions" note="Where each corrective action stands. Fills after you submit T12.1."><span /></Panel>;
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
  return (
    <>
      <Tiles>{["Green", "Amber", "Red"].map((s) => <Tile key={s} n={count(by, s)} label={s} tone={toneOf(s)} sub={{ Green: "At or above target", Amber: "Between threshold and target", Red: "Below the threshold" }[s]} />)}</Tiles>
      <Panel title="Your five measures against their targets" note="Values at 30 November 2026, from your measure cards."><MeasureList todo /></Panel>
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
  const { after, bars: riskBars, out } = useRisks();
  const { cs, bars, n } = useControls();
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
        <Tile n={out(after)} label="Risks still above the appetite" sub={`of ${after.length}, after treatment`} />
        <Tile n={n("Implemented")} label="Controls implemented" sub={`of ${cs.length}`} />
        <Tile n={count(all, "Fully met")} label="Clause requirements fully met" sub={`of ${total(all)}`} />
        <Tile n={acts.length ? (overdue?.rows.length ?? 0) : "Not yet"} label="Actions overdue" sub={acts.length ? `of ${total(acts)}` : "Counted after you submit T12.1"} />
      </Tiles>
      <div className="gap-3 @3xl:columns-2 print:columns-2 [&>*:not(:last-child)]:mb-3">
        <Panel title="Risks" note={`After treatment: ${line(riskBars[1].parts)}`}><Stack title="Risks by rating" bars={riskBars} unit={["risk", "risks"]} /></Panel>
        <Panel title="Controls" note={`${n("Partially implemented")} controls are partly in place and ${n("Not implemented")} not at all.`}><Stack hint={false} title="Controls by theme" bars={bars} unit={["control", "controls"]} /></Panel>
        <Panel title="Clauses 4 to 10" note={line(all)}><Stack hint={false} title="Requirements by clause" bars={status} unit={["requirement", "requirements"]} /></Panel>
        <Panel title="Suppliers" note="Clauses in each supplier's contract."><Stack hint={false} title="Contract clauses by supplier" bars={supplierBars(desk, progress)} unit={["clause", "clauses"]} /></Panel>
        <Panel title="Tests and reviews" note="What each one found."><Stack hint={false} title="Results by test" bars={findingBars(desk, progress)} unit={["result", "results"]} /></Panel>
        <Panel title="Measures" note="Values at 30 November 2026."><MeasureList /></Panel>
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
