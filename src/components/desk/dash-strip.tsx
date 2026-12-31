"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { TOPBAR_NAV_ID } from "@/components/app/app-shell";
import { DASHES, activeAsk, dashById, dashOpen, dashWhen, type DashDef } from "@/lib/desk/dash";
import { effectOf, GAUGES } from "@/lib/desk/dash-effects";
import { stepKey } from "@/lib/desk/progress";
import { appZoom } from "@/lib/zoom";
import { useDesk } from "./desk-context";
import { press } from "./ui";

const LIST = Object.values(DASHES);

/** The dashboard the step in hand asks about or changes, if any. `due`: still to do, so it wears the orange dot. */
export function useStepDash(): { def: DashDef; due: boolean; why: string } | null {
  const { desk, progress, here } = useDesk();
  const ask = activeAsk(desk, progress, here);
  const effect = here && effectOf(here.task, here.n);
  const def = dashById(ask?.dash ?? (effect ? GAUGES[effect.gauge].dash : ""));
  if (!here || !def || !dashOpen(progress, def)) return null;
  const done = !!progress.done[stepKey(here.task, here.n)];
  return { def, due: !done, why: ask ? `Step ${here.n} asks about it` : `Step ${here.n} ${done ? "changed" : "changes"} it` };
}

/**
 * The office's dashboards, behind one named button in the app's header (owner, 30 Dec 2026: a row of thirteen bare icons
 * did not say what they were). The list names each one with the question it answers, as the toolbar's menus do: the one
 * the step in hand needs is the amber row, and one not open yet says when it opens.
 */
export function DashStrip({ open }: { /** The dashboard whose window is up. */ open: string | null }) {
  const { progress, here, openTool, frozen } = useDesk();
  const step = useStepDash();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the header's slot exists only once the page is mounted
  useEffect(() => setSlot(document.getElementById(TOPBAR_NAV_ID)), []);

  const [menu, setMenu] = useState(false), [left, setLeft] = useState(8);
  const box = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const down = (e: MouseEvent) => ![box, list].some((r) => r.current?.contains(e.target as Node)) && setMenu(false);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setMenu(false); box.current?.focus(); } };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key, true); };
  }, [menu]);
  // Into the list as it opens, on the step's own dashboard where it has one; the arrows walk it, and it closes once focus leaves.
  useEffect(() => { if (menu) (list.current?.querySelector<HTMLElement>("[data-target]") ?? list.current?.querySelector("button"))?.focus(); }, [menu]);
  const walk = (e: ReactKeyboardEvent) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")], i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[to].focus();
  };
  const show = (d: DashDef) => { setMenu(false); openTool(`dash|${d.id}`); };
  const toggle = () => {
    const r = box.current!.getBoundingClientRect(), z = appZoom();
    setLeft(Math.max(8, Math.min(r.left / z, window.innerWidth / z - 780)));
    setMenu(!menu);
  };

  if (!slot) return null;
  return createPortal(
    <nav aria-label="Dashboards" data-guide="dash-strip" className="flex min-w-0 flex-1 items-center">
      <button ref={box} type="button" data-dash="menu" aria-expanded={menu} aria-label={`Dashboards${step?.due ? `. ${step.why}: ${step.def.name}` : ""}`} title={step?.due ? `${step.why}: ${step.def.name}` : `What ${frozen ? "the mentee's" : "your"} work adds up to`} onClick={toggle}
        className={`relative flex h-11 items-center gap-2 rounded-full border border-[var(--frame-hair)] bg-[var(--card,#fff)] px-3.5 text-[13.5px] font-medium text-[var(--frame-ink)] shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:border-[#C7CBF5] sm:h-9 max-sm:px-2.5 max-sm:text-[13px] ${press} ${menu || open ? "border-[#C7CBF5] text-[#4338CA]" : ""}`}>
        <Icon name="chart" size={17} className="shrink-0 text-[#4338CA] max-sm:hidden" />
        Dashboards
        <Icon name="chevronDown" size={13} className={`shrink-0 opacity-60 transition-transform duration-150 max-sm:hidden ${menu ? "rotate-180" : ""}`} />
        {step?.due && <span aria-hidden className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--card,#fff)] bg-[#F59E0B]" />}
      </button>
      {/* On the page itself, not in the header: the header is under a step's window. */}
      {menu && createPortal(
        <div ref={list} data-guide-menu="dash" onKeyDown={walk} onBlur={(e) => e.relatedTarget && ![box, list].some((r) => r.current?.contains(e.relatedTarget)) && setMenu(false)} className="desk-pop fixed left-2 right-2 top-[calc(var(--hdr-h,64px)+4px)] z-[75] flex max-h-[calc(100dvh/var(--app-zoom)-var(--hdr-h,64px)-24px)] flex-col overflow-hidden rounded-[14px] border border-[#C9CED8] bg-white shadow-[0_12px_32px_rgba(17,24,39,0.18)] md:left-[var(--at)] md:right-auto md:w-[min(772px,calc(100vw/var(--app-zoom)-16px))]" style={{ transformOrigin: "top left", "--at": `${left}px` } as CSSProperties}>
          <div className="shrink-0 border-b border-[#DDE1E8] bg-[#F7F8FA] px-4 py-2.5">
            <p className="text-[14.5px] font-semibold text-[#111827]">Dashboards</p>
            <p className="text-[13px] text-[#5B6474]">{frozen ? "What the mentee's work adds up to, counted from the tables they filled in." : "What your work adds up to, counted from the tables you fill in."}</p>
          </div>
          <ul className="min-h-0 overflow-y-auto p-1.5 md:columns-2 md:gap-1.5">
            {LIST.map((d) => {
              const can = dashOpen(progress, d), mine = step?.due && step.def.id === d.id;
              return (
                <li key={d.id} className="break-inside-avoid">
                  <button type="button" data-dash={d.id} data-target={mine || undefined} onClick={() => show(d)} className={`flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left ${press} ${mine ? "bg-[#FFFBF2] shadow-[inset_3px_0_0_#D97706]" : open === d.id ? "bg-[#EEF0FF]" : "hover:bg-[#F3F4F7]"}`}>
                    <span className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[9px] ${can ? "bg-[#EEF0FF] text-[#4338CA]" : "bg-[#F1F2F5] text-[#6B7280]"}`}><Icon name={can ? d.icon : "lock"} size={16} /></span>
                    <span className={`min-w-0 flex-1 text-[14px] font-semibold leading-snug ${can ? "text-[#111827]" : "text-[#5B6474]"}`}>{d.name}<span className="block text-[12.5px] font-normal text-[#5B6474]">{can ? d.asks : `Opens ${dashWhen(d)}`}</span></span>
                    {mine && <span className="shrink-0 rounded-[3px] bg-[#FDE7B8] px-1.5 py-0.5 text-[11px] font-semibold text-[#78350F]">Step {here?.n}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>,
        document.body,
      )}
    </nav>,
    slot,
  );
}

/** In the head of a step's window: straight to the dashboard that step asks about or changes, named, with the desk's orange dot. */
export function StepDashButton() {
  const { openTool } = useDesk();
  const step = useStepDash();
  if (!step) return null;
  return (
    <button type="button" data-dash={step.def.id} data-guide="step-dash" title={step.why} onClick={() => openTool(`dash|${step.def.id}`)}
      className={`relative inline-flex shrink-0 items-center gap-2 rounded-[10px] border border-[#C7CBF5] bg-[#F7F8FF] px-3 py-2 text-[13.5px] font-semibold text-[#4338CA] hover:bg-[#EEF0FF] pointer-coarse:min-h-11 ${press}`}>
      <Icon name={step.def.icon} size={16} />Open {step.def.name}
      {step.due && <span aria-hidden className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#F59E0B]" />}
    </button>
  );
}
