"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import type { Table } from "@/lib/desk/model";
import { cellOrder, cellTone, toneColumn } from "@/lib/desk/cell-tone";
import { ladderCell } from "@/lib/desk/tree-text";
import { downloadXlsx, withTotals, type Sheet } from "@/lib/xlsx";
import { TreeCard } from "./walk-card";
import { GlossText } from "./gloss-tip";
import { LATER_BOX, LATER_INK } from "@/components/app/later";

/** Press feedback shared by every clickable on the desk. */
export const press = "transition-transform duration-150 ease-out active:scale-[0.97] focus-ring";

/** A data table in the desk's grid language. `flush` drops the outer frame for a full-bleed table. */
export function TableView({ t, max, flush, grey, name }: { /** What the table is called: its Excel file is named after it. */ name?: string; t: Partial<Table>; max?: number; flush?: boolean; /** Rows to grey, by their first cell (a list of standards: lib/focus.ts). */ grey?: (first: string) => boolean }) {
  // A tool's own table (flush) with rows enough to look through can be searched, sorted and narrowed to one status. It
  // opens in its own order: the steps and guides speak of its rows as given. A numbered ladder's row is two rows, so a
  // table of rules is searched only.
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ j: number; down: boolean } | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const given = (t.r ?? []).slice(0, max) as string[][];
  const tools = !!flush && given.length >= 8;
  const ladders = tools && given.some((r) => r.some((c) => typeof c === "string" && ladderCell(c)));
  const sc = tools && !ladders ? toneColumn(t.h ?? [], given) : -1;
  const kinds = sc < 0 ? [] : [...new Set(given.map((r) => String(r[sc] ?? "")).filter(Boolean))].sort(cellOrder);
  const find = q.trim().toLowerCase();
  let rows = given.filter((r) => (!find || r.some((c) => String(c ?? "").toLowerCase().includes(find))) && (only === null || r[sc] === only));
  if (sort) rows = [...rows].sort((a, b) => cellOrder(String(a[sort.j] ?? ""), String(b[sort.j] ?? "")) * (sort.down ? -1 : 1));
  if (!t.h?.length) return null;
  const pin = tools && t.h.length > 5 && !grey ? "@xl:sticky @xl:left-0 @xl:z-[1]" : "";
  // Long text gets a column it can be read in: a plan of 200 letters in a 90px column made each row half a window tall.
  const long = (j: number) => { const n = tools ? Math.max(0, ...given.map((r) => String(r[j] ?? "").length)) : 0; return n > 90 ? 300 : n > 50 ? 180 : undefined; };
  return (
    <div className={`@container overflow-x-auto bg-white ${flush ? "border-b border-[#DDE1E8]" : "rounded border border-[#DDE1E8]"}`}>
      {tools && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#E9ECF1] bg-white px-3.5 py-2.5 text-[12.5px] text-[#3F4757]">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this table" aria-label="Search this table" className="focus-ring w-[210px] max-w-full rounded-[10px] border border-[#DDE1E8] bg-white px-2.5 py-1.5 text-[13px] text-[#111827] placeholder:text-[#6B7280]" />
          {kinds.length > 0 && (
            <div role="group" aria-label={`Show by ${t.h[sc]}`} className="flex flex-wrap items-center gap-1.5">
              <span>{t.h[sc]}</span>
              {kinds.map((k) => <CountChip key={k} v={k} h={t.h![sc]} n={given.filter((r) => r[sc] === k).length} on={only === k} onClick={() => setOnly(only === k ? null : k)} />)}
            </div>
          )}
          <span role="status" className="tabular-nums text-[#5B6474]">{rows.length === given.length ? `${given.length} rows` : `${rows.length} of ${given.length} rows`}</span>
          {(q || only !== null || sort) && <button type="button" onClick={() => { setQ(""); setOnly(null); setSort(null); }} className={`rounded px-1.5 py-0.5 font-semibold text-[#4338CA] hover:bg-[#EEF0FF] ${press}`}>Show all, in order</button>}
          <ExcelButton title={name ?? "Table"} sheet={() => ({ head: t.h!, rows: rows.map((r) => r.map((c) => (typeof c === "number" ? c : String(c ?? "")))) })} />
        </div>
      )}
      {/* The register look (register.html): no column rules, a quiet header, the register's vocabulary as chips. */}
      <table className="w-full border-collapse text-[13.5px] leading-[1.5] tabular-nums text-[#4B5563]">
        <thead className="bg-[#F8F9FB] font-sans text-left text-[10.5px] uppercase tracking-[0.08em] text-[#6B7280]">
          <tr>
            {t.h.map((h, j) => (
              <th key={h} aria-sort={sort?.j === j ? (sort.down ? "descending" : "ascending") : undefined} style={{ minWidth: long(j) }} className={`min-w-[84px] border-y border-b-[#E3E5EA] border-t-[#E8EAEF] px-3.5 py-3 align-bottom font-semibold leading-[1.4] ${j || !pin ? "" : `${pin} bg-[#F8F9FB]`}`}>
                <span className="flex items-end gap-1"><span><GlossText text={h} /></span>
                {/* Beside the heading, not around it: a heading's terms are buttons of their own. */}
                {tools && !ladders && h && (
                  <button type="button" onClick={() => setSort(sort?.j !== j ? { j, down: false } : sort.down ? null : { j, down: true })} aria-label={`Sort by ${h}`} className={`focus-ring grid h-5 w-5 shrink-0 translate-y-[2px] place-items-center rounded ${sort?.j === j ? "bg-[#EEF0FF] text-[#4338CA]" : "text-[#6B7280] hover:bg-[#E9ECF1] hover:text-[#111827]"}`}>
                    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden fill="currentColor"><path d="M6 1.5 9 5H3z" opacity={sort?.j === j && sort.down ? 0.3 : 1} /><path d="M6 10.5 3 7h6z" opacity={sort?.j === j && !sort.down ? 0.3 : 1} /></svg>
                  </button>
                )}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            // A numbered ladder cell (Ref-Rules R01) is drawn as the tree card: inside its cell where the table is wide
            // enough, else in a full-width row under it, so a phone reads it without a sideways scroll.
            const lj = r.findIndex((c) => typeof c === "string" && ladderCell(c));
            const lad = lj >= 0 ? ladderCell(r[lj] as string) : null;
            const card = lad && <TreeCard title={t.h?.[0] === "Rule" ? `Rule ${r[0]}` : "Decision tree"} steps={lad.steps} />;
            return (
              <Fragment key={i}>
                <tr data-later={grey?.(String(r[0])) || undefined} className={`hover:[&>td]:bg-[#FAFAFC] ${grey?.(String(r[0])) ? `${LATER_BOX} ${LATER_INK}` : ""}`}>
                  {r.map((c, j) => (
                    <td key={j} className={`border-b border-[#EEF0F3] px-3.5 py-3 align-top first:font-semibold first:text-[#111827] ${j || !pin ? "" : `${pin} bg-white`} ${lad ? "@max-xl:border-b-0" : ""}`}>
                      {j === lj && lad ? (
                        <div className="grid gap-2 @xl:min-w-[260px]">
                          {lad.lead && <p>{lad.lead}</p>}
                          <div className="@max-xl:hidden">{card}</div>
                          {lad.tail && <p>{lad.tail}</p>}
                        </div>
                      ) : typeof c === "string" && c ? (
                        <Toned v={c} h={t.h?.[j]} />
                      ) : (
                        c
                      )}
                    </td>
                  ))}
                </tr>
                {card && (
                  <tr className="@xl:hidden">
                    <td colSpan={t.h?.length} className="border-b border-[#EEF0F3] px-3.5 pb-3">
                      {/* The table may still scroll sideways (a long word elsewhere): the card keeps to the visible width. */}
                      <div className="sticky left-3.5 w-[calc(100cqw-1.75rem)]">{card}</div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {tools && rows.length === 0 && <p className="px-3.5 py-5 text-[13.5px] text-[#3F4757]">No row matches{q.trim() ? ` “${q.trim()}”` : ""}. Clear the search, or show every row.</p>}
      {max && (t.r?.length ?? 0) > max && (
        <p className="border-t border-[#E9ECF1] px-3.5 py-2 text-[12px] text-[#5B6474]">{(t.r?.length ?? 0) - max} more rows</p>
      )}
    </div>
  );
}

/** Downloads the rows on screen as an Excel file, with a sheet of totals where they have a status. */
export function ExcelButton({ title, sheet }: { title: string; sheet: () => Omit<Sheet, "name"> }) {
  const [failed, setFailed] = useState(false);
  return (
    <button type="button" onClick={() => { setFailed(false); downloadXlsx(title, withTotals({ name: title, ...sheet() })).catch(() => setFailed(true)); }} className={`ml-auto inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[12.5px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] print:hidden ${press}`}>
      <Icon name="download" size={13} /><span role="status">{failed ? "Download failed. Try again" : "Download Excel"}</span>
    </button>
  );
}

/** A status with how many rows have it; pressed, the table shows those rows only. */
export function CountChip({ v, h, n, on, onClick, label }: { v: string; h?: string; n: number; on: boolean; onClick: () => void; label?: string }) {
  const t = cellTone(v, h);
  return (
    <button type="button" aria-pressed={on} aria-label={`${label ?? v}: ${n} ${n === 1 ? "row" : "rows"}`} onClick={onClick} className={`rounded-md border px-2 py-[2px] text-[12px] font-semibold leading-[1.4] tabular-nums ${press} ${t?.kind === "chip" ? t.cls : "bg-[#F1F2F5] text-[#4B5563]"} ${on ? "border-[#111827]" : "border-transparent"}`}>
      {label ?? v} {n}
    </button>
  );
}

/**
 * A register's value as a real register draws it (redesign, register.html): its vocabulary as a coloured
 * chip, Yes/No in bold, "See description" quiet; anything else as written (lib/desk/cell-tone).
 */
export function Toned({ v, h }: { v: string; h?: string }) {
  const t = cellTone(v, h);
  if (!t) return <>{v}</>;
  if (t.kind === "strong") return <span className="font-semibold text-[#111827]">{v}</span>;
  if (t.kind === "muted") return <span className="italic text-[#6B7280]">{v}</span>;
  return <span data-tone className={`inline-block rounded-md border px-2 py-[2px] text-[12px] font-semibold leading-[1.4] ${t.cls.includes("border-[") ? t.cls : `border-transparent ${t.cls}`}`}>{v}</span>;
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">{children}</div>;
}

export function Chip({ icon, children, onClick, tone = "slate" }: { icon?: IconName; children: ReactNode; onClick?: () => void; tone?: "slate" | "indigo" | "amber" | "emerald" }) {
  const tones = {
    slate: "bg-white text-slate-700 ring-slate-200 hover:ring-slate-300",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200 hover:ring-indigo-300",
    amber: "bg-amber-50 text-amber-800 ring-amber-200 hover:ring-amber-300",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:ring-emerald-300",
  }[tone];
  const cls = `inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium ring-1 ${tones}`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} ${press}`}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </button>
  ) : (
    <span className={cls}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

/** Answer text from the task card: a sentence or a list of them. */
export function Answer({ a }: { a: string | string[] | undefined }) {
  if (!a) return <p className="text-slate-500">Not answered for this item.</p>;
  if (Array.isArray(a))
    return (
      <ul className="grid gap-1.5 pl-4 list-disc marker:text-slate-300">
        {a.map((x) => <li key={x}>{x}</li>)}
      </ul>
    );
  return <p>{a}</p>;
}
