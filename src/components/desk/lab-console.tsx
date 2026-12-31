"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { checkFailure, reportCheckFailure } from "@/lib/desk/check-error";
import { useAuth } from "@/components/auth/auth-provider";
import { GuidedTour, markTourSeen, type TourStep } from "@/components/app/guided-tour";
import { useDesk } from "./desk-context";
import { FloatWindow } from "./float-window";
import { allCaptures, captureFilters, deleteCapture, filterLabel, filterValues, keptFor, labFindings, labRows, LAB_SHOW_AFTER, partRows, rowCells, sourceView, whereParts, type Lab, type LabCapture, type LabPart, type LabRef, type LabRow, type LabState } from "@/lib/desk/labs";
import { contentToken } from "@/lib/desk/docs";
import { deepMap, toLearner } from "@/lib/desk/names";
import { askMentor, MentorNudge, setOpenLab } from "@/lib/desk/where";
import { labWhy, offerWhy } from "@/lib/desk/mentor-help";
import { ExInput } from "@/components/ui/example-field";

const NONE: LabState = { parts: {} };
const $ = (sel: string) => document.querySelector<HTMLElement>(sel);
const utcNow = () => `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;

async function sha256(text: string) {
  if (!crypto.subtle) return "";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

const partDone = (part: LabPart, s: LabState) => (part.kind === "capture" ? s.parts[part.id]?.correct === true : !!s.parts[part.id]?.rows);

/**
 * The Tech Lab's one console: any simulator's screens as views with filters and Search, Capture evidence, and the
 * lab's questions beside them, one at a time. Everything specific to a lab is its data (lib/desk/labs.ts).
 * A capture records the rows the filters left, so finding the defect IS the answer; the server compares them.
 */
export function LabWindow({ lab: ref, index, onClose }: { lab: LabRef; index: number; onClose: () => void }) {
  const { desk, progress, update, complete, frozen } = useDesk();
  const [lab, setLab] = useState<Lab | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [viewKey, setViewKey] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [guideAt, setGuideAt] = useState(-1);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    setOpenLab(ref.id); // the study assistant reads "question 2" against this lab
    return () => setOpenLab(null);
  }, [ref.id]);

  useEffect(() => {
    api.content(`/desk/labs/${ref.id}.json`, contentToken())
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((raw: Lab) => {
        const l = deepMap(raw, toLearner); // in the learner's names (lib/desk/names.ts)
        setLab(l);
        setViewKey(l.views[0].key);
      })
      .catch(() => setFailed(true));
  }, [ref.id, attempt]);

  const view = lab?.views.find((v) => v.key === viewKey);
  const shown = useMemo(() => (view ? labRows(view, filters, q) : []), [view, filters, q]);
  const filterText = view ? filterLabel(view, filters, q) : "";

  const captures = allCaptures(progress);
  const mine = captures.filter((c) => c.lab === ref.id);
  const state = progress.labs?.[ref.id] ?? NONE;
  const setState = useCallback((fn: (s: LabState) => LabState) => update((p) => ({ ...p, labs: { ...p.labs, [ref.id]: fn(p.labs?.[ref.id] ?? NONE) } })), [ref.id, update]);

  const capture = async () => {
    if (!view) return;
    const ids = shown.map((r) => r[0]);
    const utc = utcNow();
    const sha = await sha256(JSON.stringify([ref.id, view.key, filterText, ids, utc, desk.mentee]));
    update((p) => {
      const all = p.labCaptures ?? [];
      const c: LabCapture = { ref: `E${all.length + 1}`, lab: ref.id, view: view.key, viewTitle: view.title, filter: filterText, ids, utc, sha };
      return { ...p, labCaptures: [...all, c] };
    });
  };
  const clear = () => {
    setFilters({});
    setQ("");
  };
  // A tab named in a question's "Where to look", or by a wrong capture's message: opens it as its own tab button does.
  const openTab = (key: string) => {
    setViewKey(key);
    clear();
    $('[data-lab="tabs"]')?.scrollIntoView({ block: "start", behavior: "smooth" }); // on a phone the console sits below the question
  };

  // The guide practises on a harmless filter, so it never shows an answer.
  const live = useRef({ filters, count: mine.length });
  useEffect(() => {
    live.current = { filters, count: mine.length };
  }, [filters, mine.length]);
  const startCount = useRef(0);
  const guide: TourStep[] = useMemo(() => {
    if (!lab) return [];
    const g = lab.guide;
    return [
      { title: "What you will do", body: `${lab.atWork} Here you filter the console, capture what it shows and answer one question at a time.`, getEl: () => $('[data-lab="task"]') },
      { title: "The console's screens", body: "These tabs are the application's own screens. The question on the right says which one to read.", getEl: () => $('[data-lab="tabs"]') },
      { title: "Try a filter", body: `Work one real row first: set ${g.col} to ${g.value}. This is the console's real data, so the rows left are real; the practice answers no question. The table keeps only the rows that match.`, getEl: () => $(`[data-lab-filter="${g.col}"]`), nextWhen: () => live.current.filters[g.col] === g.value, doIt: `Set ${g.col} to ${g.value}` },
      { title: "Capture evidence", body: "Press Capture evidence. It records this screen, the filters and exactly the rows left in the table, with the UTC time.", getEl: () => $('[data-lab="capture"]'), onEnter: () => { startCount.current = live.current.count; }, waitFor: () => live.current.count > startCount.current, doIt: "Press Capture evidence" },
      { title: "Read what it shows", body: "Read the rows left: a finding starts like this, with a filter that leaves exactly the rows a question names. Then you capture them, so anyone can rely on what you saw without opening the console.", getEl: () => $('[data-lab="trail"]') },
      { title: "Your evidence ref", body: "This is the reference a colleague can rely on: E-number, screen, filter, rows, UTC time and a SHA-256. This one was practice, so it answers no question: you may delete it, as any capture no right answer rests on. Evidence › Capture Screenshot lists the captures you keep.", getEl: () => $('[data-lab="trail"]') },
      { title: "Now the questions", body: "Each question's Where to look gives the steps: the tab (press its name to open it), each filter and what to set it to, then Capture evidence. Choose that capture under the question and check it. Replay any time with ▶ Show me how.", getEl: () => $('[data-lab="guide"]') },
    ];
  }, [lab]);
  const base = `grc101.guide.lab.${ref.id}`;
  const startGuide = useCallback(() => setGuideAt(0), []);
  // Not by itself (only an Activity step's own guide does, see autoGuide): the brief's "Show me how" starts it.

  const current = lab?.parts.find((p) => !partDone(p, state));
  const findings = labFindings(progress, ref.id);
  // The last answer in: bring the findings and their Mark complete button into view.
  const findingsBox = useRef<HTMLElement>(null);
  const allAnswered = !!lab && !current;
  useEffect(() => {
    if (allAnswered && !state.done) findingsBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [allAnswered, state.done]);

  return (
    <FloatWindow
      tall
      title={`${lab?.sim ?? "Tech Lab"} · ${lab?.title ?? ""}`}
      eyebrow={lab ? `Systems · Tech Lab · ${lab.product} · ${lab.org}` : "Systems · Tech Lab"}
      leading={<span className="grid h-7 w-7 place-items-center rounded bg-[#111827] text-white"><Icon name="grid" size={14} /></span>}
      onClose={onClose}
      index={index}
      width={1240}
      left="max(12px, calc((100vw / var(--app-zoom) - 1240px) / 2))"
    >
      {!lab ? (
        failed ? (
          <div data-lab="failed" className="grid justify-items-start gap-2 p-4 text-[13.5px] text-[#5B6474]">
            <p>The console could not load. Your work is safe. This is usually a short break in the connection.</p>
            <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white focus-ring">Try again</button>
          </div>
        ) : <p className="p-4 text-[13.5px] text-[#5B6474]">Opening the console…</p>
      ) : (
        <div className="flex min-h-full flex-col min-[900px]:h-full min-[900px]:flex-row">
          <aside data-lab="task" className={`${frozen ? "mentee-view " : ""}order-1 flex shrink-0 flex-col gap-3 border-b border-[#DDE1E8] bg-[#F7F8FA] p-3 min-[900px]:order-2 min-[900px]:w-[372px] min-[900px]:overflow-y-auto min-[900px]:border-b-0 min-[900px]:border-l`}>
            <Brief lab={lab} onGuide={frozen ? undefined : startGuide} fresh={!frozen && mine.length === 0 && !lab.parts.some((x) => partDone(x, state))} />
            {lab.parts.map((p, i) =>
              partDone(p, state) ? <DonePart key={p.id} n={i + 1} part={p} lab={lab} state={state} captures={captures} open={lab.parts[i + 1] === current} /> : p === current ? frozen ? <p key={p.id} className="rounded border border-[#DDE1E8] bg-white px-3 py-2 text-[13px] text-[#3F4757]"><strong className="font-semibold text-[#111827]">{i + 1}. {p.title}</strong> · Not answered yet</p> : <Part key={p.id} n={i + 1} part={p} lab={lab} openTab={openTab} state={state} setState={setState} labId={ref.id} captures={mine} total={lab.parts.length} /> : null,
            )}
            {!current && (
              // Answering the last question does not finish the lab: Mark complete does, and only then is it recorded.
              // The lab is a required part of its task, so until it is pressed the box is amber and says that Submit waits for it.
              <section ref={findingsBox} data-lab="findings" data-state={state.done ? "done" : "open"} className={`grid gap-2 rounded border bg-white p-3 text-[13px] ${state.done ? "border-[#BBF7D0]" : "border-[#F59E0B] shadow-[inset_3px_0_0_#F59E0B]"}`}>
                <p className="font-semibold text-[#111827]">Findings for {lab.feed}</p>
                <ul className="grid list-disc gap-1.5 pl-4 leading-relaxed text-[#3F4757]">{findings.map((f) => <li key={f}>{f}</li>)}</ul>
                {state.done ? (
                  <p className="text-[12.5px] text-[#15803D]">Complete. This lab is recorded and counts toward {lab.related}. Close this console to go back to your task.</p>
                ) : frozen ? <p className="text-[12.5px] font-medium text-[#78350F]">Every question is answered. The lab is not marked complete yet.</p> : (
                  <>
                    <p className="text-[12.5px] font-medium text-[#78350F]">Not complete yet. {lab.related}&apos;s Submit task stays closed until you press Mark complete.</p>
                    <button type="button" onClick={() => complete("lab", ref.id)} className="h-9 rounded bg-[#4338CA] px-4 text-[13px] font-semibold text-white hover:brightness-110">Mark complete</button>
                  </>
                )}
              </section>
            )}
            <section data-lab="trail" className="rounded border border-[#DDE1E8] bg-white p-3">
              <p className="text-[12px] font-semibold text-[#3F4757]">Your captures</p>
              {mine.length === 0 ? <p className="mt-1 text-[12.5px] text-[#5B6474]">None yet. Capture evidence records what the table shows.</p> : (
                <ul className="mt-1 grid gap-1.5">
                  {mine.map((c) => {
                    // A capture no right answer rests on may be deleted, after a confirm; one that does says why it stays.
                    const kept = keptFor(state, c.ref, lab.parts);
                    return (
                      <li key={c.ref} data-capture={c.ref} data-mine={frozen || undefined} className={`text-[12px] leading-snug text-[#3F4757] ${frozen ? "rounded px-2 py-1 [&_*]:!text-inherit" : ""}`}>
                        <span className="font-mono font-semibold text-[#111827]">{c.ref}</span> · {c.viewTitle} · {c.filter} · {c.ids.length} {c.ids.length === 1 ? "row" : "rows"}
                        <span className="block font-mono text-[11px] text-[#5B6474]">{c.utc}{c.sha ? ` · SHA-256 ${c.sha}` : ""}</span>
                        {kept ? (
                          <span data-lab="kept" className="block text-[11.5px] text-[#5B6474]">{kept}</span>
                        ) : frozen ? null : confirming === c.ref ? (
                          <span className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-[12px] text-[#78350F]">Delete {c.ref}? Its number is not used again.</span>
                            <button type="button" data-lab="delete-yes" onClick={() => { update((p) => ({ ...p, labCaptures: deleteCapture(p.labCaptures ?? [], c.ref, utcNow()) })); setConfirming(null); }} className="h-7 rounded bg-[#B91C1C] px-2.5 text-[12px] font-semibold text-white hover:brightness-110">Delete</button>
                            <button type="button" onClick={() => setConfirming(null)} className="h-7 rounded border border-[#C9CED8] bg-white px-2.5 text-[12px] font-semibold text-[#3F4757]">Keep</button>
                          </span>
                        ) : (
                          <button type="button" data-lab="delete" aria-label={`Delete ${c.ref}`} onClick={() => setConfirming(c.ref)} className="mt-1 inline-flex h-7 items-center gap-1 rounded border border-[#C9CED8] bg-white px-2 text-[12px] font-semibold text-[#3F4757] hover:border-[#B91C1C] hover:text-[#B91C1C]">
                            <Icon name="x" size={12} /> Delete
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>

          <div className="order-2 flex min-h-0 min-w-0 flex-1 flex-col bg-white min-[900px]:order-1">
            <p className="flex flex-wrap gap-x-3 border-b border-[#2A2E3B] bg-[#12141C] px-3 py-1.5 font-mono text-[11.5px] text-[#F1F2F6]">
              <span>{lab.sim}</span><span>{lab.tenant}</span><span>as of {lab.asOf}</span><span className="text-[#FDE7B8]">Training simulation · synthetic data</span>
            </p>
            <div data-lab="tabs" role="tablist" className="flex flex-wrap border-b border-[#DDE1E8] bg-[#F7F8FA]">
              {lab.views.map((v) => (
                <button key={v.key} type="button" role="tab" aria-selected={v.key === viewKey} onClick={() => { setViewKey(v.key); clear(); }} className={`min-h-9 px-3 py-1.5 text-[13px] font-semibold focus-ring ${v.key === viewKey ? "bg-white text-[#111827] shadow-[inset_0_-2px_0_#111827]" : "text-[#5B6474] hover:text-[#111827]"}`}>{v.title}</button>
              ))}
            </div>
            {view && (
              <>
                <p className="px-3 pt-2 text-[12.5px] text-[#5B6474]">{view.sub}</p>
                <div className="flex flex-wrap items-end gap-2 px-3 py-2">
                  {view.filters.map((c) => {
                    const vals = filterValues(view, c);
                    // Sized to its longest value, so a value is never cut to something it is not ("Supplier maintainer; Pa…").
                    return (
                      <label key={c} data-lab-filter={c} className="grid min-w-0 max-w-full gap-0.5 text-[11.5px] text-[#5B6474]">
                        {c}
                        <select value={filters[c] ?? ""} title={filters[c] || "All"} onChange={(e) => setFilters((f) => ({ ...f, [c]: e.target.value }))} className="h-8 max-w-full rounded border border-[#C9CED8] bg-white px-1.5 text-[13px] text-[#111827]">
                          <option value="">All</option>
                          {vals.map((x) => <option key={x}>{x}</option>)}
                        </select>
                      </label>
                    );
                  })}
                  <label className="grid gap-0.5 text-[11.5px] text-[#5B6474]">
                    Search
                    <ExInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. any word" className="h-8 w-[130px] rounded border border-[#C9CED8] px-1.5 text-[13px] text-[#111827] placeholder:text-[#6B7280]" />
                  </label>
                  <button type="button" onClick={clear} className="h-8 rounded border border-[#C9CED8] bg-white px-2.5 text-[12.5px] font-semibold text-[#3F4757] hover:bg-[#F3F4F7]">Clear filters</button>
                  <span data-lab="count" className="h-8 content-center text-[12.5px] tabular-nums text-[#3F4757]">{shown.length} of {view.rows.length} rows</span>
                  {!frozen && <button type="button" data-lab="capture" onClick={capture} disabled={!shown.length} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded bg-[#111827] px-3 text-[13px] font-semibold text-white hover:brightness-110 disabled:bg-[#E3E6EC] disabled:text-[#6B7280]"><Icon name="camera" size={14} /> Capture evidence</button>}
                </div>
                <div data-lab="table" className="max-h-[380px] min-h-0 flex-1 overflow-auto border-t border-[#DDE1E8] min-[900px]:max-h-none">
                  <table className="w-full border-collapse text-[12.5px]">
                    <thead className="sticky top-0 z-[1] bg-[#F7F8FA] text-left text-[11px] uppercase tracking-[0.06em] text-[#5B6474]">
                      <tr>{view.cols.map((c) => <th key={c} className="whitespace-nowrap border-b border-r border-[#DDE1E8] px-2.5 py-1.5 font-semibold last:border-r-0">{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {shown.map((r) => <tr key={r[0]}>{r.map((c, j) => <td key={j} className={`border-b border-r border-[#E9ECF1] px-2.5 py-1.5 align-top text-[#3F4757] last:border-r-0 first:font-medium first:text-[#111827] ${c.length > 40 ? "min-w-[260px]" : "whitespace-nowrap"}`}>{c}</td>)}</tr>)}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
          {guideAt >= 0 && (
            <LabGuide
              steps={guide}
              step={guideAt}
              onStep={setGuideAt}
              onClose={(email) => {
                setGuideAt(-1);
                clear();
                markTourSeen(base, email);
              }}
            />
          )}
        </div>
      )}
    </FloatWindow>
  );
}

/** The walkthrough, remembered per learner: apart from the window, which a mentor opens too, with no learner signed in. */
function LabGuide({ onClose, ...rest }: Omit<ComponentProps<typeof GuidedTour>, "onClose"> & { onClose: (email?: string) => void }) {
  const { user } = useAuth();
  return <GuidedTour {...rest} onClose={() => onClose(user?.email)} />;
}

/** `fresh`: nothing captured or answered yet, so the walkthrough is offered where the learner starts reading. */
function Brief({ lab, onGuide, fresh }: { lab: Lab; onGuide?: () => void; fresh: boolean }) {
  const n = lab.parts.length;
  // Tester report, 3 Dec 2026 (LedgerSim): the request read as one paragraph and nothing said where to start, what the
  // filters were for or what Capture evidence does. How the lab works comes first; the request follows it.
  const how: ReactNode[] = [
    <>Answer the {n} questions below in order. One is open at a time.</>,
    <>Each question has numbered steps under <strong className="font-semibold text-[#111827]">Where to look</strong>: the tab to open and what to set each filter to.</>,
    <><strong className="font-semibold text-[#111827]">Capture evidence</strong> saves exactly the rows left in the table. Choose that capture under the question, then press <strong className="font-semibold text-[#111827]">Check this capture</strong>.</>,
  ];
  return (
    <section className="grid gap-2 text-[13px] leading-relaxed text-[#3F4757]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">Required lab · {lab.related}</p>
        {onGuide && <button type="button" data-lab="guide" onClick={onGuide} className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[12px] font-semibold ${fresh ? "border-[#111827] bg-[#111827] text-white" : "border-[#C9CED8] bg-white text-[#3F4757]"}`}><Icon name="play" size={12} /> Show me how</button>}
      </div>
      <div data-lab="how" className="rounded border border-[#DDE1E8] bg-[#F8F9FB] px-2.5 py-2">
        <p className="text-[12.5px] font-semibold text-[#111827]">How this lab works</p>
        <ol className="mt-1 grid gap-1 text-[12.5px]">
          {how.map((t, i) => (
            <li key={i} className="grid grid-cols-[1.3em_1fr]"><span className="font-semibold tabular-nums text-[#111827]">{i + 1}.</span><span>{t}</span></li>
          ))}
        </ol>
        {fresh && <p className="mt-1.5 text-[12.5px]">First time in a lab? <span className="font-semibold text-[#111827]">Show me how</span>, above, does one practice filter and capture with you, on rows that answer no question.</p>}
      </div>
      {/* Open until the first capture or answer, then folded so the open question sits higher. */}
      <details data-lab="request" open={fresh || undefined}>
        <summary className="cursor-pointer text-[12.5px] font-semibold text-[#111827]">The request from the {lab.owner[0]}</summary>
        <p className="mt-1">{lab.owner[1]}</p>
      </details>
      <details className="border-y-[3px] border-double border-[#C9CED8] py-1.5">
        <summary className="cursor-pointer text-[12.5px] font-semibold text-[#111827]">The rules you apply</summary>
        <dl className="mt-1 grid gap-1.5 text-[12.5px]">
          {lab.rules.map(([k, v]) => <div key={k}><dt className="font-semibold text-[#3F4757]">{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <p className="mt-1.5 text-[12px] text-[#5B6474]">{lab.context}</p>
      </details>
    </section>
  );
}

/** "Where to look": its numbered steps as a list, each tab it names as a button that opens that tab, **x** in bold. */
function Where({ text, lab, openTab }: { text: string; lab: Lab; openTab: (key: string) => void }) {
  const inline = (t: string) =>
    whereParts(t, lab.views).map((x, i) =>
      typeof x === "string" ? (
        <Fragment key={i}>{x.split(/\*\*(.+?)\*\*/).map((y, j) => (j % 2 ? <strong key={j} className="font-semibold text-[#111827]">{y}</strong> : y))}</Fragment>
      ) : (
        <button key={i} type="button" data-lab-tab={x.key} onClick={() => openTab(x.key)} className="mx-0.5 inline rounded-sm border border-[#C9CED8] bg-white px-1.5 text-[12.5px] font-semibold text-[#111827] shadow-[inset_0_-2px_0_#111827] hover:bg-[#F3F4F7]">{x.title}</button>
      ),
    );
  const [head, ...steps] = text.split(/ (?=\d\) )/);
  const lead = /^\d\) /.test(head) ? "" : head;
  const items = lead ? steps : [head, ...steps];
  return (
    <div data-lab="where" className="rounded bg-[#FFFBF2] px-2 py-1.5 text-[12.5px] leading-relaxed text-[#78350F]">
      <p><span className="font-semibold">Where to look:</span> {lead && inline(lead.replace(/ 1\) $/, ""))}</p>
      {items.length > 0 && (
        <ol className="mt-0.5 grid gap-0.5">
          {items.map((t) => (
            <li key={t} className="grid grid-cols-[1.3em_1fr]">
              <span className="font-semibold tabular-nums">{t.match(/^(\d)\)/)?.[1]}.</span>
              <span>{inline(t.replace(/^\d\) /, ""))}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** A row of a rows question, with the cells its "Where to look" says to look it up by: "SM-2314 · Supplier S-1155 · Date …". */
function RowLabel({ id, cells }: { id: string; cells: [string, string][] }) {
  return (
    <span className="min-w-0">
      <span className="font-mono text-[12.5px] font-semibold text-[#111827]">{id}</span>
      {cells.map(([c, v]) => (
        <span key={c} className="text-[12px] text-[#3F4757]">
          {" "}· {c} <span className="font-semibold text-[#111827]">{v}</span>
        </span>
      ))}
    </span>
  );
}

function Part({ n, total, part, lab, openTab, state, setState, labId, captures }: { n: number; total: number; part: LabPart; lab: Lab; openTab: (key: string) => void; state: LabState; setState: (fn: (s: LabState) => LabState) => void; labId: string; captures: LabCapture[] }) {
  const [ref, setRef] = useState("");
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // A capture from another tab is not sent: it says which tab it is from and which this question needs, and spends no check.
  const [elsewhere, setElsewhere] = useState<LabCapture | null>(null);
  const r = state.parts[part.id];
  const rows = part.kind === "rows" ? partRows(part, state, captures) : [];
  const src = sourceView(lab, part);
  const need = part.kind === "capture" ? lab.views.find((v) => v.key === part.view) : undefined;

  type Out = { correct?: boolean | null; hint?: string | null; why?: string | null; rows?: ({ label: string } & LabRow)[]; findings?: string[]; misses?: number; released?: boolean; recipe?: string | null };
  const send = async (body: object, apply: (o: Out, s: LabState) => LabState) => {
    setBusy(true);
    setError("");
    try {
      const o = await api.post<Out>("/me/desk/lab", { id: labId, part: part.id, ...body });
      setState((s) => {
        const next = apply(o, s);
        return o.findings?.length ? { ...next, findings: o.findings } : next;
      });
    } catch (e) {
      setError(checkFailure(e));
      reportCheckFailure(e, `The Tech Lab ${labId} part ${part.id}`);
    } finally {
      setBusy(false);
    }
  };
  const checkCapture = () => {
    const c = captures.find((x) => x.ref === ref);
    if (!c) return;
    if (need && c.view !== need.key) return setElsewhere(c);
    setElsewhere(null);
    // The filters it was made with, so a wrong one is told which filter is off (api/desk.filter_hint).
    const f = captureFilters(c.filter, lab.views.find((v) => v.key === c.view)?.filters ?? []);
    send({ view: c.view, ids: c.ids, filters: f.set, search: f.q }, (o, s) => ({ ...s, parts: { ...s.parts, [part.id]: { ref, correct: o.correct, hint: o.hint ?? undefined, why: o.why ?? undefined, misses: o.misses, released: o.released || undefined, recipe: o.recipe ?? undefined } } }));
  };
  // After three wrong checks the server shows the way (the filter to apply, never the rows). The part is then recorded as
  // shown, not found; the capture is still the learner's to make, so the lab can complete.
  const showMe = () => send({ show: true }, (o, s) => ({ ...s, parts: { ...s.parts, [part.id]: { ...s.parts[part.id], correct: false, misses: o.misses, released: true, recipe: o.recipe ?? undefined } } }));
  const checkRows = () =>
    send({ picks: rows.map((label) => ({ label, pick: picks[label] })) }, (o, s) => ({ ...s, parts: { ...s.parts, [part.id]: { rows: Object.fromEntries((o.rows ?? []).map(({ label, ...x }) => [label, x])) } } }));

  return (
    <section data-lab="part" data-part={part.id} className="grid gap-2 rounded border-[1.5px] border-[#111827] bg-white p-3 text-[13px]">
      <p className="text-[12px] font-semibold text-[#5B6474]">Question {n} of {total}</p>
      <h3 className="text-[14px] font-bold text-[#111827]">{part.title}</h3>
      <p className="leading-relaxed text-[#3F4757]">{part.ask}</p>
      <Where text={part.where} lab={lab} openTab={openTab} />
      {part.kind === "capture" ? (
        <>
          <label className="grid gap-0.5 text-[12px] text-[#5B6474]">
            The capture that answers this
            <select aria-label="The capture that answers this" value={ref} onChange={(e) => { setRef(e.target.value); setElsewhere(null); }} className="h-9 rounded border border-[#C9CED8] bg-white px-1.5 text-[13px] text-[#111827]">
              <option value="">{captures.length ? "Choose a capture" : "No capture yet"}</option>
              {captures.map((c) => <option key={c.ref} value={c.ref}>{c.ref} · {c.viewTitle} · {c.ids.length} {c.ids.length === 1 ? "row" : "rows"}</option>)}
            </select>
          </label>
          <button type="button" disabled={!ref || busy} onClick={checkCapture} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white disabled:bg-[#E3E6EC] disabled:text-[#6B7280]">{busy ? "Checking…" : "Check this capture"}</button>
          {elsewhere && need ? (
            <p role="status" data-lab="elsewhere" className="text-[12.5px] leading-relaxed text-[#B91C1C]">
              {elsewhere.ref} is from the {elsewhere.viewTitle} tab; this question needs the{" "}
              <button type="button" onClick={() => openTab(need.key)} className="font-semibold underline underline-offset-2">{need.title} tab</button>. Open it, follow the steps above and capture again.
            </p>
          ) : (
            r?.correct === false && <p role="status" data-lab="hint" className="text-[12.5px] leading-relaxed text-[#B91C1C]">{r.hint}</p>
          )}
          {/* Two wrong checks on this question (the server's count): the AI mentor can say why, from the capture itself. */}
          {!elsewhere && r?.correct === false && !r.released && !!r.hint && offerWhy(r.misses) && <MentorNudge id={`${lab.id}-${part.id}`} />}
          {!elsewhere && r?.correct === false && !r.released && !!r.hint && offerWhy(r.misses) && (
            <button type="button" data-ask="why" onClick={() => askMentor({ text: labWhy(lab.sim, n, part.title, r.ref ?? "", r.hint ?? "") })} className="inline-flex h-8 w-fit items-center gap-1.5 rounded border border-[#C7CBF5] bg-white px-2.5 text-[12.5px] font-semibold text-[#4338CA] hover:bg-[#F5F6FF]">
              <Icon name="chat" size={13} /> Ask the mentor why
            </button>
          )}
          {r?.released && r.recipe ? (
            <p data-lab="recipe" className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-2 py-1.5 text-[12.5px] leading-relaxed text-[#78350F]"><span className="font-semibold">The answer, shown to you:</span> {r.recipe} This question will be recorded as shown, not found.</p>
          ) : (
            (r?.misses ?? 0) >= LAB_SHOW_AFTER && <button type="button" data-lab="show-answer" disabled={busy} onClick={showMe} className="h-9 rounded border border-[#C9CED8] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F3F4F7] disabled:opacity-60">Show me the answer</button>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-1.5">
            {rows.map((l) => (
              <label key={l} data-row={l} className="grid gap-1 text-[13px]">
                <RowLabel id={l} cells={rowCells(src, part.cols, l)} />
                <select aria-label={l} value={picks[l] ?? ""} onChange={(e) => setPicks((x) => ({ ...x, [l]: e.target.value }))} className="h-9 min-w-0 rounded border border-[#C9CED8] bg-white px-1.5 text-[13px] text-[#111827]">
                  <option value="">Choose</option>
                  {part.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
            ))}
          </div>
          <button type="button" disabled={busy || rows.some((l) => !picks[l])} onClick={checkRows} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white disabled:bg-[#E3E6EC] disabled:text-[#6B7280]">{busy ? "Checking…" : "Check my answers"}</button>
        </>
      )}
      {error && <p className="text-[12.5px] text-[#B91C1C]">{error}</p>}
    </section>
  );
}

/** A finished part, one line that opens on the answer. The last finished stays open: its why is what the learner reads next. */
function DonePart({ n, part, lab, state, captures, open }: { n: number; part: LabPart; lab: Lab; state: LabState; captures: LabCapture[]; open: boolean }) {
  const r = state.parts[part.id];
  const src = sourceView(lab, part);
  const rows = Object.entries(r.rows ?? {});
  const right = rows.filter(([, x]) => x.correct).length;
  const cap = captures.find((c) => c.ref === r.ref);
  return (
    <details open={open} data-lab="done" data-part={part.id} className="rounded border border-[#DDE1E8] bg-white px-3 py-2 text-[13px]">
      <summary className="cursor-pointer font-semibold text-[#111827]">{n}. {part.title} · {part.kind === "capture" ? r.released ? <span data-lab="shown" className="text-[#78350F]">Shown, not found · {r.ref}</span> : <span className="text-[#15803D]">Right, {r.ref}</span> : <span className={right === rows.length ? "text-[#15803D]" : "text-[#B91C1C]"}>{right} of {rows.length} right</span>}</summary>
      {part.kind === "capture" ? (
        <div className="mt-1 grid gap-1 text-[12.5px] leading-relaxed text-[#3F4757]">
          <p className="font-mono text-[12px] text-[#111827]">{cap?.ids.join(", ")}</p>
          {r.released ? <p>{r.recipe}</p> : <p>{r.why}</p>}
        </div>
      ) : (
        <ul className="mt-1 grid gap-1.5 text-[12.5px] leading-relaxed text-[#3F4757]">
          {rows.map(([l, x]) => (
            <li key={l} data-row-result={l}>
              <RowLabel id={l} cells={part.kind === "rows" ? rowCells(src, part.cols, l) : []} />: {x.correct ? <span className="text-[#15803D]">right, {x.best}</span> : <span className="text-[#B91C1C]">you chose {x.pick}. Answer: {x.best}</span>}. {x.why}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
