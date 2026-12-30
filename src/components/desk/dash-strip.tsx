"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { TOPBAR_NAV_ID } from "@/components/app/app-shell";
import { DASHES, activeAsk, dashOpen, dashWhen, type DashDef } from "@/lib/desk/dash";
import { EFFECTS, effectOf, GAUGES } from "@/lib/desk/dash-effects";
import { stepKey } from "@/lib/desk/progress";
import { appZoom } from "@/lib/zoom";
import { useDesk } from "./desk-context";
import { press } from "./ui";

const LIST = Object.values(DASHES);

/**
 * The office's dashboards, across the app's header (owner, 30 Dec 2026): each its own, with its own icon and question.
 * The one the step in hand changes or asks about carries the toolbar's orange dot; one a finished step has just changed
 * says so until it is opened. Icon and name on a wide screen, the icon alone on a small laptop; on a phone or tablet one
 * Dashboards button opens them as a list.
 */
export function DashStrip({ open }: { /** The dashboard whose window is up. */ open: string | null }) {
  const { desk, progress, here, openTool } = useDesk();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the header's slot exists only once the page is mounted
  useEffect(() => setSlot(document.getElementById(TOPBAR_NAV_ID)), []);

  // What the steps finished on this visit changed, until it is looked at.
  const [seen, setSeen] = useState(progress.done);
  const [fresh, setFresh] = useState<string[]>([]);
  if (seen !== progress.done) {
    setSeen(progress.done);
    const now = Object.keys(progress.done).filter((k) => progress.done[k] && !seen[k] && EFFECTS[k]);
    // One step at a time is a learner finishing it; many at once is the saved work arriving.
    if (now.length === 1) setFresh((f) => [...new Set([...f, GAUGES[EFFECTS[now[0]].gauge].dash])]);
  }
  if (open && fresh.includes(open)) setFresh((f) => f.filter((x) => x !== open));

  const ask = activeAsk(desk, progress, here);
  const effect = here && !progress.done[stepKey(here.task, here.n)] ? effectOf(here.task, here.n) : undefined;
  const changes = effect && GAUGES[effect.gauge].dash;
  const note = (d: DashDef) =>
    !dashOpen(progress, d) ? `Opens ${dashWhen(d)}` : ask?.dash === d.id ? "Your step asks about this one" : changes === d.id ? "Your step changes this one" : fresh.includes(d.id) ? "Changed by the step you finished" : "";
  const due = (d: DashDef) => (ask ? ask.dash === d.id : changes === d.id);

  const [menu, setMenu] = useState(false), [left, setLeft] = useState(8);
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const down = (e: MouseEvent) => ![box, list].some((r) => r.current?.contains(e.target as Node)) && setMenu(false);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setMenu(false); box.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key, true); };
  }, [menu]);
  // Into the list as it opens; the arrows walk it, and it closes once focus leaves.
  useEffect(() => { if (menu) list.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }, [menu]);
  const walk = (e: ReactKeyboardEvent) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")], i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[to].focus();
  };
  const show = (d: DashDef) => { setMenu(false); openTool(`dash|${d.id}`); };

  if (!slot) return null;
  const mark = (d: DashDef) => due(d)
    ? <span aria-hidden className="block h-2 w-2 rounded-full bg-[#F59E0B]" />
    : fresh.includes(d.id) && <span aria-hidden className="grid h-3.5 w-3.5 place-items-center rounded-full bg-[#15803D] text-white"><Icon name="check" size={8} strokeWidth={4} /></span>;
  return createPortal(
    <nav aria-label="Dashboards" data-guide="dash-strip" className="@container min-w-0 flex-1">
      <ul className="hidden items-stretch justify-center @[456px]:flex">
        {LIST.map((d) => {
          const on = open === d.id, can = dashOpen(progress, d);
          return (
            <li key={d.id}>
              <button type="button" data-dash={d.id} aria-pressed={on} aria-label={[d.name, note(d)].filter(Boolean).join(". ")} title={`${d.name}: ${d.asks}${note(d) ? ` ${note(d)}.` : ""}`} onClick={() => show(d)}
                className={`relative flex h-[52px] min-w-[35px] flex-col items-center justify-center gap-[5px] rounded-[10px] text-[12.5px] font-medium leading-none @[770px]:min-w-[44px] @[770px]:px-[5px] @[860px]:min-w-[50px] @[860px]:px-2 ${press} ${on ? "bg-[var(--card,#fff)] text-[#4338CA] shadow-[0_1px_2px_rgba(15,23,42,0.12)]" : due(d) ? "bg-[var(--card,#fff)] font-semibold text-[var(--frame-ink)]" : can ? "text-[var(--frame-ink)] hover:bg-[var(--card,#fff)]" : "text-[var(--frame-muted)] hover:bg-[var(--card,#fff)]"}`}>
                <span className="relative">
                  <Icon name={d.icon} size={19} strokeWidth={1.7} />
                  {!can && <Icon name="lock" size={9} strokeWidth={2.5} className="absolute -right-2.5 -top-1" />}
                  <span className="absolute -right-2.5 -top-1">{can && mark(d)}</span>
                </span>
                <span className="hidden @[770px]:inline">{d.short}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div ref={box} className="relative flex @[456px]:hidden">
        <button type="button" data-dash="menu" aria-expanded={menu} aria-label="Dashboards" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setLeft(Math.max(8, Math.min(r.left, window.innerWidth - 396 * appZoom()) / appZoom())); setMenu(!menu); }} className={`relative flex h-11 min-w-10 items-center justify-center gap-2 rounded-[10px] px-2 text-[13.5px] font-medium text-[var(--frame-ink)] hover:bg-[var(--card,#fff)] ${press} ${open || menu ? "bg-[var(--card,#fff)]" : ""}`}>
          <Icon name="chart" size={19} />
          <span className="hidden @[110px]:inline">Dashboards</span>
          {(ask || changes || fresh.length > 0) && <span className="absolute right-1 top-1.5">{mark(LIST.find(due) ?? LIST.find((d) => fresh.includes(d.id))!)}</span>}
        </button>
      </div>
      {/* On the page itself, not in the header: the header is under a step's window. */}
      {menu && createPortal(
        <div ref={list} data-guide-menu="dash" onKeyDown={walk} onBlur={(e) => e.relatedTarget && ![box, list].some((r) => r.current?.contains(e.relatedTarget)) && setMenu(false)} className="desk-pop fixed left-2 right-2 top-[calc(var(--hdr-h,64px)+4px)] z-[75] max-h-[calc(100dvh/var(--app-zoom)-var(--hdr-h,64px)-24px)] overflow-y-auto rounded-[14px] border border-[#C9CED8] bg-white p-1.5 shadow-[0_12px_32px_rgba(17,24,39,0.18)] sm:left-[var(--at)] sm:right-auto sm:w-[380px]" style={{ transformOrigin: "top", "--at": `${left}px` } as CSSProperties}>
          <ul>
            {LIST.map((d) => {
              const can = dashOpen(progress, d);
              return (
                <li key={d.id}>
                  <button type="button" data-dash={d.id} onClick={() => show(d)} className={`flex w-full items-start gap-3 rounded-[10px] px-2.5 py-2 text-left hover:bg-[#F3F4F7] ${press} ${open === d.id ? "bg-[#EEF0FF]" : ""}`}>
                    <Icon name={can ? d.icon : "lock"} size={18} className={`mt-0.5 shrink-0 ${can ? "text-[#4338CA]" : "text-[#5B6474]"}`} />
                    <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-[#111827]">{d.name}<span className="block text-[12.5px] font-normal text-[#5B6474]">{note(d) || d.asks}</span></span>
                    <span className="mt-1.5 shrink-0">{can && mark(d)}</span>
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
