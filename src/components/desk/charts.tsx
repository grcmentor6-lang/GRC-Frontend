"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { markOf, say, total, type Bar, type Part, type Row, type Tone } from "@/lib/desk/dash";
import { press } from "./ui";

/**
 * The desk's charts (docs/CHARTS_AND_TABLES_PLAN.md): a number tile, stacked bars, a risk heatmap and a bar against its
 * target. Plain HTML, no chart library. Every chart says its result in a sentence, writes each count on its mark, and
 * has the same numbers as a table; a line under it reads out the mark being pointed at or focused, since a floating tip
 * would be cut off by the window it sits in. Where rows may be listed, a mark is a button that lists them.
 */
/** The pale ones get a thin edge: the fill alone is under 3:1 against the card. */
const EDGED: Tone[] = ["l1", "none", "good", "warn", "high"];
export const fill = (t: Tone) => ({ background: `var(--dv-${t})`, color: `var(--dv-${t}-ink)`, ...(t === "todo" && { border: "1.5px dashed var(--dv-todo-line)" }), ...(EDGED.includes(t) && { boxShadow: "inset 0 0 0 1px var(--dv-todo-line)" }) });
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function Panel({ title, note, children, right }: { title: string; note?: ReactNode; children: ReactNode; right?: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0 break-inside-avoid rounded-[14px] border border-[#DDE1E8] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <h3 id={id} className="text-[15px] font-semibold text-[#111827]">{title}</h3>
        {right}
      </div>
      {note && <p className="mt-1 max-w-[70ch] text-[13px] leading-relaxed text-[#3F4757]">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Set while a step asks the learner to select a mark here (dash.ts DASH_READS): selecting one answers it, as well as listing its rows. */
export const PickMark = createContext<((mark: string) => void) | null>(null);

/** One headline number. The word beside the mark says what the colour says. */
export function Tile({ n, label, tone, sub }: { n: ReactNode; label: string; tone?: Tone; sub?: string }) {
  return (
    <div className="min-w-0 rounded-[14px] border border-[#DDE1E8] bg-white px-3.5 py-3">
      <p className="text-[24px] font-semibold leading-none tabular-nums text-[#111827]">{n}</p>
      <p className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-[#3F4757]">
        {tone && <span aria-hidden className="mt-[4px] h-2.5 w-2.5 shrink-0 rounded-[3px]" style={fill(tone)} />}
        {label}
      </p>
      {sub && <p className="mt-0.5 text-[12px] leading-snug text-[#5B6474]">{sub}</p>}
    </div>
  );
}
export const Tiles = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">{children}</div>;

function Legend({ parts }: { parts: { name: string; tone: Tone; n?: number }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#3F4757]">
      {parts.map((p) => (
        <li key={p.name} className="flex items-start gap-1.5"><span aria-hidden className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-[3px]" style={fill(p.tone)} /><span>{p.name}{p.n !== undefined && <span className="tabular-nums"> {p.n}</span>}</span></li>
      ))}
    </ul>
  );
}

/** The rows behind a mark. A row of a task still open is counted but not named: its name would answer the task (dash.ts `held`). */
export function RowList({ title, rows: all, onClear }: { title: string; rows: Row[]; onClear?: () => void }) {
  const rows = all.filter((r) => !r.held), held = all.filter((r) => r.held), tasks = [...new Set(held.map((r) => r.held))].sort().join(", ");
  return (
    <div className="desk-pop mt-3 overflow-hidden rounded-[10px] border border-[#DDE1E8] print:hidden" style={{ transformOrigin: "top" }}>
      <div className="flex items-center justify-between gap-3 border-b border-[#E9ECF1] bg-[#F7F8FA] px-3 py-2">
        <p className="text-[13px] font-semibold text-[#111827]" role="status">{title}</p>
        {onClear && <button type="button" onClick={onClear} className={`shrink-0 rounded px-1.5 py-0.5 text-[12.5px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] ${press}`}>Close list</button>}
      </div>
      <ul tabIndex={rows.length > 4 ? 0 : undefined} aria-label={title} className="focus-ring max-h-[260px] divide-y divide-[#E9ECF1] overflow-y-auto bg-white">
        {rows.map((r, i) => (
          <li key={`${r.id}-${i}`} className="grid grid-cols-[minmax(64px,auto)_1fr] gap-x-3 px-3 py-2 text-[13px] leading-snug">
            <span className="font-semibold tabular-nums text-[#111827]">{r.id}</span>
            <span className="min-w-0 text-[#3F4757]">
              {r.title}
              {(r.meta || r.mine) && <span className="mt-0.5 block text-[12px] text-[#5B6474]">{[r.mine && "Added by you", r.meta].filter(Boolean).join(" · ")}</span>}
            </span>
          </li>
        ))}
        {held.length > 0 && <li className="px-3 py-2 text-[13px] leading-snug text-[#5B6474]">{held.length} {rows.length > 0 && "more "}from {tasks}, named here once you submit {tasks.includes(",") ? "each task" : "it"}.</li>}
      </ul>
    </div>
  );
}

/** The chart's numbers as a table: for a screen reader, for copying, and for anyone who would rather read than look. */
export function AsTable({ cap, cols, rows }: { cap: string; cols: string[]; rows: (string | number)[][] }) {
  return (
    <details className="group mt-3 print:hidden">
      <summary className="focus-ring inline-block cursor-pointer rounded text-[12.5px] font-semibold text-[#4338CA]">Show as a table</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px] tabular-nums text-[#3F4757]">
          <caption className="sr-only">{cap}</caption>
          <thead className="static"><tr>{cols.map((c) => <th key={c} scope="col" className="border-b border-[#DDE1E8] px-2 py-1.5 font-semibold text-[#111827]">{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j} className="border-b border-[#E9ECF1] px-2 py-1.5">{c}</td> : <th key={j} scope="row" className="border-b border-[#E9ECF1] px-2 py-1.5 font-medium text-[#111827]">{c}</th>))}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * Stacked bars, one per row, all to the same scale: a longer bar holds more. `list` lets a segment list its rows; it is
 * off where the list itself would answer a step still to come (the lowest maturity levels: T11.1 step 4).
 */
export function Stack({ title, bars, unit, list = true, hint = true, solo }: { /** One bar alone, under a heading that already names it: its name is only read out, and the key goes in the bar's own order, with counts. */ solo?: boolean; title: string; bars: Bar[]; unit: [string, string]; list?: boolean; /** Off where another chart of the page already says a bar can be selected. */ hint?: boolean }) {
  const [at, setAt] = useState<string | null>(null);
  const [sel, setSel] = useState<{ b: string; p: string } | null>(null);
  const pick = useContext(PickMark);
  const max = Math.max(1, ...bars.map((b) => total(b.parts)));
  // One entry per colour, in stacking order: tests that name a pass differently ("Within SLA", "Compliant") share one.
  const names = (t: Tone) => [...new Set(bars.flatMap((b) => b.parts).filter((p) => p.tone === t).map((p) => p.name))].join(", ");
  const legend: { tone: Tone; name: string; n?: number }[] = solo ? bars[0].parts.map((p) => ({ tone: p.tone, name: p.name, n: p.rows.length })) : ORDER.map((tone) => ({ tone, name: names(tone) })).filter((l) => l.name);
  const picked = sel && bars.find((b) => b.label === sel.b)?.parts.find((p) => p.name === sel.p);
  return (
    <div>
      {legend.length > 0 && <Legend parts={legend} />}
      <div className={`grid gap-2.5 ${solo ? "" : "@lg:grid-cols-[minmax(110px,auto)_1fr] @lg:gap-x-4"}`}>
        {bars.map((b) => (
          <div key={b.label} className={`grid min-w-0 gap-1 ${solo ? "" : "@lg:col-span-2 @lg:grid-cols-subgrid @lg:items-center"}`}>
            <p className={solo ? "sr-only" : "min-w-0 text-[13px] leading-snug text-[#111827]"}><span className="font-semibold">{b.label}</span>{b.sub && <span className="text-[#5B6474] @lg:block @lg:text-[12px]"><span className="@lg:hidden"> · </span>{b.sub}</span>}</p>
            {b.waits ? (
              <p className="rounded-[4px] border border-dashed border-[#C9CED8] px-2 py-[3px] text-[12.5px] text-[#5B6474]">Fills as you work on {b.waits}</p>
            ) : (
              <div className="flex h-6 gap-[2px]" style={{ width: `${Math.max(8, (total(b.parts) / max) * 100)}%` }}>
                {b.parts.map((p, i) => {
                  const words = `${b.label}: ${say([p])}`;
                  const on = sel?.b === b.label && sel.p === p.name;
                  const cls = `grid h-6 min-w-[22px] place-items-center text-[12px] font-semibold tabular-nums ${i === b.parts.length - 1 ? "rounded-r-[4px]" : ""}`;
                  const point = { onPointerEnter: () => setAt(words), onPointerLeave: () => setAt(null) };
                  return list ? (
                    <button key={p.name} type="button" data-mark={markOf(b.label, p.name)} aria-pressed={on} aria-label={`${words}. List ${p.rows.length === 1 ? "it" : "them"}`} onClick={() => { setSel(on ? null : { b: b.label, p: p.name }); pick?.(markOf(b.label, p.name)); }} onFocus={() => setAt(words)} onBlur={() => setAt(null)} {...point} className={`${cls} dv-seg focus-ring ${on ? "outline-2 outline-offset-2 outline-[var(--dv-line)]" : ""}`} style={{ ...fill(p.tone), flex: `${p.rows.length} 1 0` }}>{p.rows.length}</button>
                  ) : (
                    <span key={p.name} {...point} className={cls} style={{ ...fill(p.tone), flex: `${p.rows.length} 1 0` }}>{p.rows.length}</span>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      <p aria-hidden className="mt-2.5 min-h-[19px] text-[12.5px] text-[#5B6474] print:hidden">{at ?? (list && hint ? "Select part of a bar to list what is in it." : "")}</p>
      {picked && sel && <RowList title={`${sel.b}: ${say([picked])}`} rows={picked.rows} onClear={() => setSel(null)} />}
      <AsTable cap={title} cols={["", ...legend.map((p) => p.name), "Total"]} rows={bars.map((b) => [b.label, ...(b.waits ? legend.map(() => "–") : legend.map((l) => total(b.parts.filter((p) => (solo ? p.name === l.name : p.tone === l.tone))))), b.waits ? `in ${b.waits}` : plural(total(b.parts), ...unit)])} />
    </div>
  );
}
const ORDER: Tone[] = ["good", "l1", "l2", "l3", "l4", "warn", "high", "bad", "none", "todo"];

/** One bar on its own, for a split of a single total. */
export const Split = ({ title, parts, unit, hint }: { title: string; parts: Part[]; unit: [string, string]; hint?: boolean }) => <Stack title={title} bars={[{ label: title, parts }]} solo unit={unit} hint={hint} />;

export interface HeatRow extends Row { l: number; i: number }
/** The 5 × 5 matrix: likelihood up, impact across, each square its rating's colour and the number of risks in it. */
export function Heatmap({ when, rows, bandOf, toneOf, limit, scales, rated = true }: { /** Off until the learner has set the rating bands (dash.ts ratedYet): the risks are placed, with no score, colour or appetite. */ rated?: boolean; /** Which scores it draws: the first half of its marks' names. */ when: string; rows: HeatRow[]; bandOf: (score: number) => string; toneOf: (b: string) => Tone; /** Squares scoring above it lie outside the appetite: a heavy line parts them. */ limit: number; scales: { l: string; i: string } }) {
  const [sel, setSel] = useState<string | null>(null);
  const pick = useContext(PickMark);
  const [at, setAt] = useState<string | null>(null);
  const inCell = (l: number, i: number) => rows.filter((r) => r.l === l && r.i === i);
  const picked = sel ? inCell(Number(sel[0]), Number(sel[2])) : [];
  const top = rated ? [...rows].sort((a, b) => b.l * b.i - a.l * a.i) : rows.map((r) => ({ ...r, meta: `Likelihood ${r.l}, impact ${r.i}` }));
  return (
    <div className="grid items-start gap-x-5 @2xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      <div>
      <div className="grid max-w-[460px] grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-[3px]" role="group" aria-label="Risk matrix, likelihood by impact">
        <p className="col-span-6 mb-0.5 text-[12.5px] text-[#5B6474]">{scales.l}, 5 at the top</p>
        {[5, 4, 3, 2, 1].map((l) => [
          <span key={`l${l}`} aria-hidden className="grid w-5 place-items-center text-[12.5px] font-semibold tabular-nums text-[#5B6474]">{l}</span>,
          ...[1, 2, 3, 4, 5].map((i) => {
            const s = l * i, xs = inCell(l, i), b = bandOf(s), mine = xs.filter((r) => r.mine).length, k = `${l},${i}`;
            const words = `Likelihood ${l}${rated ? ` × impact ${i} = ${s}, ${b}` : `, impact ${i}`}: ${xs.length ? plural(xs.length, "risk") : "no risks"}${mine ? `, ${mine} of them yours` : ""}`;
            const edge = rated && s > limit ? { borderLeft: (i > 1 && l * (i - 1) <= limit) ? "3px solid var(--dv-line)" : undefined, borderBottom: (l > 1 && (l - 1) * i <= limit) ? "3px solid var(--dv-line)" : undefined } : {};
            const tone = rated ? toneOf(b) : "none", style = { background: `var(--dv-${tone})`, color: `var(--dv-${tone}-ink)`, ...edge };
            const cls = "relative grid h-11 place-items-center rounded-[5px] text-[15px] font-semibold tabular-nums @sm:h-12";
            return xs.length ? (
              <button key={k} type="button" data-mark={markOf(when, k)} aria-pressed={sel === k} aria-label={`${words}. List ${xs.length === 1 ? "it" : "them"}`} onClick={() => { setSel(sel === k ? null : k); pick?.(markOf(when, k)); }} onPointerEnter={() => setAt(words)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(words)} onBlur={() => setAt(null)} className={`${cls} dv-seg focus-ring ${sel === k ? "outline-2 outline-offset-1 outline-[var(--dv-line)]" : ""}`} style={style}>
                {/* On white in both themes, so the count stands out from the square's colour. */}
                <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1 leading-none ${mine ? "-translate-y-[5px]" : ""}`} style={{ background: "#fff", color: "#0b1130" }}>{xs.length}</span>
                {mine > 0 && <span className="absolute bottom-0.5 text-[10.5px] font-semibold leading-none">{mine === xs.length ? "yours" : `${mine} yours`}</span>}
              </button>
            ) : (
              <span key={k} aria-hidden onPointerEnter={() => setAt(words)} onPointerLeave={() => setAt(null)} className={cls} style={style} />
            );
          }),
        ])}
        <span />
        {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className="text-center text-[12.5px] font-semibold tabular-nums text-[#5B6474]">{i}</span>)}
        <span />
        <p className="col-span-5 text-[12.5px] text-[#5B6474]">{scales.i}, 5 on the right</p>
      </div>
      {rated && <div className="mt-2"><Legend parts={[...new Set([1, 2, 3, 4, 5].flatMap((l) => [1, 2, 3, 4, 5].map((i) => l * i)).sort((x, y) => x - y).map(bandOf))].map((b) => ({ tone: toneOf(b), name: b }))} /></div>}
      <p aria-hidden className="mt-2 min-h-[19px] text-[12.5px] text-[#5B6474] print:hidden">{at ?? "Select a square to list its risks."}</p>
      </div>
      {/* The list has a place of its own beside the matrix: the highest scores until a square is chosen. */}
      {picked.length > 0 ? <RowList title={`Likelihood ${sel![0]}, impact ${sel![2]}: ${plural(picked.length, "risk")}`} rows={picked} onClear={() => setSel(null)} /> : <RowList title={rated ? "The highest scores" : "The risks in the register"} rows={rated ? top.slice(0, 5) : top} />}
      <div className="@2xl:col-span-2"><AsTable cap={rated ? "Every risk with its score" : "Every risk with its likelihood and impact"} cols={["Risk", "Likelihood", "Impact", ...(rated ? ["Score", "Rating"] : [])]} rows={top.map((r) => [r.id, r.l, r.i, ...(rated ? [r.l * r.i, r.status] : [])])} /></div>
    </div>
  );
}

/** A measure as a bar, 0 to 100%, with its target and its threshold named on the scale. */
export function Target({ label, sub, value, target, floor, status, tone, todo }: { label: string; sub: string; value: number; target: number; floor: number; status: string; tone: Tone; todo?: string }) {
  const pick = useContext(PickMark);
  const pc = (x: number) => `${Math.max(0, Math.min(100, x))}%`;
  return (
    <div className="break-inside-avoid border-t border-[#E9ECF1] py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p className="min-w-0 text-[13.5px] leading-snug text-[#111827]"><span className="font-semibold tabular-nums">{label}</span> {sub}</p>
        <p className="flex items-center gap-1.5 text-[13.5px] font-semibold tabular-nums text-[#111827]"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={fill(tone)} />{value}% <span className="font-medium text-[#3F4757]">{status}</span>
          {pick && <button type="button" data-mark={markOf("measure", label)} aria-label={`Select ${label}`} onClick={() => pick(markOf("measure", label))} className={`ml-1.5 rounded-[8px] border border-[#C7CBF5] bg-[#F7F8FF] px-2.5 py-1 text-[12.5px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] pointer-coarse:min-h-11 ${press}`}>Select</button>}
        </p>
      </div>
      <div className="relative mt-2 h-4 rounded-r-[4px] bg-[#E9ECF1]" role="img" aria-label={`${value}% against a target of ${target}%; below ${floor}% management acts`}>
        <span className="absolute inset-y-0 left-0 rounded-r-[4px]" style={{ ...fill(tone), width: pc(value) }} />
        <span className="absolute -inset-y-1 w-0 border-l-2 border-[var(--dv-line)]" style={{ left: pc(Math.min(99.6, target)) }} />
        <span className="absolute -inset-y-1 w-0 border-l-2 border-dashed border-[var(--dv-line)]" style={{ left: pc(floor) }} />
      </div>
      <p className="mt-2 text-[12.5px] text-[#5B6474]">Target {target}% (solid line). Below {floor}%, management acts (dashed line).</p>
      {todo && <p className="mt-1 max-w-[75ch] text-[13px] leading-relaxed text-[#3F4757]">{todo}</p>}
    </div>
  );
}
