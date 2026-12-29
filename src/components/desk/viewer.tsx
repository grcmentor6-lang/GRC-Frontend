"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { PhyPlan } from "./phy-plan";
import { useDesk, type ViewItem } from "./desk-context";
import { TableView, Label, press } from "./ui";
import type { ToolMock } from "@/lib/desk/model";
import { DOC_TEXT } from "@/lib/desk/docs";
import { DocCitation } from "./doc-text";
import { PreparedFor } from "./prepared-for";
import { NoteList } from "./step-text";
import { isLater } from "@/lib/focus";
import { LATER_BOX, LATER_INK, LaterLegend } from "@/components/app/later";

/** The pack screens that list standards side by side. Read-only reference: the ones outside GRC 101's focus are
 *  greyed (lib/focus.ts). Never a screen a step answers in. */
export const LISTS_STANDARDS = new Set(["frameworks|Framework Library", "learn|Framework Quick Reference"]);
// Tasks that grade the mentee on entries those screens grey: while one is in hand the screens show no grey and no legend.
// Empty since GRC 101 was rebuilt to the Lead Implementer workbook (docs/li101): the old F1.2 and T3.1 were the two.
const GRADED_ON_GREYED = new Set<string>();

/** "<b>Frame:</b> Please send…" → bold label + text, without dangerouslySetInnerHTML. */
function Rich({ s }: { s: string }) {
  return (
    <>
      {s.split(/<b>(.*?)<\/b>/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-slate-900">{part}</strong> : part))}
    </>
  );
}

/** The platform tool screens are mock-ups in v1.8.8: one renderer per payload kind. */
export function ToolScreen({ mock, flush, standards: listsStandards }: { mock: Pick<ToolMock, "kind" | "pl" | "stamp"> & { tool?: string }; flush?: boolean; /** A list of standards: grey the ones outside the focus. */ standards?: boolean }) {
  const { here } = useDesk();
  const standards = listsStandards && !GRADED_ON_GREYED.has(here?.task ?? "");
  const pl = mock.pl as Record<string, unknown>;
  const rows = (k: string) => (pl[k] as unknown[][] | undefined) ?? [];
  const [q, setQ] = useState("");
  const hit = (p: string) => !q.trim() || p.replace(/<\/?b>/g, "").toLowerCase().includes(q.trim().toLowerCase());
  const table = Array.isArray(pl.h) ? <TableView t={{ h: pl.h as string[], r: rows("r") as string[][] }} flush={flush} name={mock.tool} grey={standards ? isLater : undefined} /> : null;
  return (
    <div className={flush ? "grid" : "grid gap-3"}>
      {/* Not pinned: the table's own heading row is pinned to the same edge, and a pinned legend covered it. */}
      {standards && <LaterLegend className={`bg-white ${flush ? "border-b border-[#E9ECF1] px-3.5 py-2.5" : "rounded border border-[#E9ECF1] px-3 py-2"}`} />}
      {flush && table}
      <div className={flush ? "grid gap-3 p-4 empty:hidden" : "contents"}>
      {rows("kpis").length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
          {rows("kpis").map(([k, v, s], i) => (
            <div key={i} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <div className="text-[11.5px] text-slate-500">{String(k)}</div>
              <div className="text-[18px] font-semibold text-slate-900 tabular-nums">{String(v)}</div>
              <div className="text-[11.5px] text-slate-500">{String(s)}</div>
            </div>
          ))}
        </div>
      )}
      {mock.kind === "console" && <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">Tech Lab · synthetic training data · read-only</p>}
      {!flush && table}
      {rows("i").map(([t, d, s], i) => (
        <div key={i} data-term={String(t)} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-slate-800">{String(t)}</div>
            <div className="text-[12.5px] text-slate-500">{String(d)}</div>
          </div>
          {s ? <span className="shrink-0 text-[11.5px] text-slate-500 tabular-nums">{String(s)}</span> : null}
        </div>
      ))}
      {rows("f").length > 0 && (
        <dl className="grid gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
          {rows("f").map(([k, v], i) => (
            <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 bg-white px-3 py-2 text-[12.5px]">
              <dt className="text-slate-500">{String(k)}</dt>
              <dd className="text-slate-800">{String(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {rows("wide").map(([k, v], i) => (
        <div key={`w${i}`} className="grid gap-0.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px]">
          <div className="text-slate-500">{String(k)}</div>
          <div className="text-slate-800">{String(v)}</div>
        </div>
      ))}
      {rows("p").length > 0 &&
        ((pl.p as string[]).every((p) => /^<b>[^<]+<\/b>\s/.test(p)) ? (
          // Every line a "<b>Name</b> meaning" entry (a reference, a set of sentence frames): a ruled
          // two-column list, so the names line up and each meaning is read beside its name.
          <>
          {/* Search (UX101 W4, C-05): the Quick Reference is 40 entries long; an entry's name or its text. */}
          {(pl.p as string[]).length > 8 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this list" aria-label="Search this list" className="w-full rounded border border-[#DDE1E8] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#6B7280] focus-ring" />}
          {q.trim() && !(pl.p as string[]).some(hit) && <p className="text-[13px] text-[#5B6474]">No entry matches “{q.trim()}”.</p>}
          <dl className="@container divide-y divide-[#E9ECF1] rounded-lg border border-slate-200 bg-white text-[13px] leading-relaxed empty:hidden">
            {(pl.p as string[]).filter(hit).map((p) => {
              const [, name, text] = p.match(/^<b>([^<]+)<\/b>\s*([\s\S]*)$/)!;
              return (
                <div key={name} data-term={name} data-later={(standards && isLater(name)) || undefined} className={`grid gap-x-4 gap-y-0.5 px-4 py-2.5 @[560px]:grid-cols-[minmax(0,180px)_1fr] ${standards && isLater(name) ? `${LATER_BOX} ${LATER_INK}` : ""}`}>
                  <dt className="font-semibold text-[#111827]">{name}</dt>
                  <dd className="text-slate-700"><Rich s={text} /></dd>
                </div>
              );
            })}
          </dl>
          </>
        ) : (
          <div className="grid gap-2 rounded-lg border border-slate-200 bg-white p-4 text-[14px] leading-[1.5] text-slate-700">
            {(pl.p as string[]).map((p, i) => <p key={i}><Rich s={p} /></p>)}
          </div>
        ))}
      {rows("b").map(([t, v, s], i) => (
        <div key={i} className="grid gap-1">
          <div className="flex justify-between gap-3 text-[12.5px]">
            <span className="truncate text-slate-700">{String(t)}</span>
            <span className="shrink-0 text-slate-500 tabular-nums">{String(v)} · {String(s)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(100, Number(v))}%` }} />
          </div>
        </div>
      ))}
      {rows("k").length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
          {rows("k").map(([k, v, s], i) => (
            <div key={i} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <div className="text-[11.5px] text-slate-500">{String(k)}</div>
              <div className="text-[18px] font-semibold text-slate-900 tabular-nums">{String(v)}</div>
              <div className="text-[11.5px] text-slate-500">{String(s)}</div>
            </div>
          ))}
        </div>
      )}
      {rows("capture").length > 0 && (
        <div className="grid gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-[12.5px] font-semibold text-slate-800">Capture evidence</p>
          {(pl.capture as string[]).map((c) => (
            <p key={c} className="flex items-start gap-2 text-[12.5px] text-slate-600"><Icon name="check" size={13} className="mt-0.5 shrink-0 text-emerald-600" />{c}</p>
          ))}
        </div>
      )}
      {typeof pl.note === "string" && (
        <div className="flex items-start gap-2">
          <Icon name="shield" size={13} className="mt-0.5 shrink-0 text-[#6B7280]" />
          <NoteList text={pl.note} quiet className="min-w-0" />
        </div>
      )}
      </div>
    </div>
  );
}

function Body({ item }: { item: ViewItem }): { eyebrow: string; title: string; body: ReactNode } {
  const { desk } = useDesk();
  switch (item.kind) {
    case "rule": {
      const [name, text] = desk.rules[item.id] ?? ["Unknown rule", ""];
      return { eyebrow: "Learn › Rule tables", title: `${item.id} · ${name}`, body: <p className="text-[14px] leading-relaxed text-slate-700">{text}</p> };
    }
    case "page":
      return { eyebrow: "Learn › Reference pages", title: item.id, body: desk.pages[item.id] ? <TableView t={desk.pages[item.id]} /> : <p>Not in this programme.</p> };
    case "tpl": {
      const [task, code, desc, where] = desk.tpls[item.id] ?? ["", "", "", ""];
      return {
        eyebrow: "Template",
        title: item.id,
        body: (
          <div className="grid gap-3 text-[14px] leading-[1.5] text-slate-700">
            <p>{desc}</p>
            <p><span className="text-slate-500">Produces</span> {code} <span className="text-slate-500">for</span> {task}</p>
            <p><span className="text-slate-500">Issued in</span> {where}</p>
          </div>
        ),
      };
    }
    case "ds":
      return { eyebrow: "Your data file", title: item.id, body: desk.ds[item.id] ? <>{item.id === "PHY" && <PhyPlan />}<TableView t={desk.ds[item.id]} max={100} /></> : <p>Released with its week.</p> };
    case "doc": {
      // "SITL-ADD-16#7": the document, and the sections the step cites.
      const [doc, secs] = item.id.split("#");
      const cites = secs ? secs.split(",") : [];
      const lib = desk.library.docs.find(([code, title]) => code === doc || title === desk.docs[doc]);
      return {
        eyebrow: cites.length ? `Library · Section ${cites.join(", Section ")}` : "Library",
        title: `${doc} · ${desk.docs[doc] ?? lib?.[1] ?? ""}`,
        body: DOC_TEXT.has(doc) ? (
          <DocCitation id={doc} cites={cites} />
        ) : lib ? (
          <ol className="grid gap-1 text-[14px] leading-[1.5] text-slate-700">
            {lib[2].map(([n, h]) => <li key={n}><span className="inline-block w-12 text-slate-400 tabular-nums">Section {n}</span>{h}</li>)}
          </ol>
        ) : (
          <p className="text-[14px] leading-[1.5] text-slate-600">The task cites this document by section. Its headings are listed in the Library drawer.</p>
        ),
      };
    }
    case "clause":
      return { eyebrow: "ISO/IEC 27001:2022", title: `Clause ${item.id}`, body: <p className="text-[14px] text-slate-700">{desk.iso[item.id] ?? "Clause title not listed."}</p> };
    case "tool": {
      const m = desk.tp[item.id];
      return { eyebrow: `Platform tool · ${m?.stamp ?? ""}`, title: m?.tool ?? item.id.replace("|", " › "), body: m ? <ToolScreen mock={m} standards={LISTS_STANDARDS.has(item.id)} /> : <p>This tool opens in a later release.</p> };
    }
    case "panel": {
      const p = desk.tasks[item.id].panel;
      return { eyebrow: `Platform tool · ${p.stamp}`, title: p.tool, body: <ToolScreen mock={p} /> };
    }
  }
}

export function Viewer({ item, onClose }: { item: ViewItem | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[aria-label^="Guide:"]') && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [item, onClose]);
  if (!item) return null;
  return <Sheet item={item} onClose={onClose} />;
}

function Sheet({ item, onClose }: { item: ViewItem; onClose: () => void }) {
  const { eyebrow, title, body } = Body({ item });
  return (
    <div data-ref-sheet className="fixed inset-0 z-[65] flex justify-end lg:right-[var(--ask-w,0px)]" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-slate-950/25 desk-fade" />
      <aside className="desk-sheet relative flex h-full w-full max-w-[640px] flex-col bg-[#FAFAF7] shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="min-w-0">
            <Label>{eyebrow}</Label>
            <h2 className="mt-1 text-[18px] font-semibold text-slate-900 text-balance">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className={`rounded-md p-1.5 text-slate-500 hover:bg-slate-100 ${press}`} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{body}</div>
        <PreparedFor className="pl-6" />
      </aside>
    </div>
  );
}
