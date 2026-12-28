"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import w from "./control-wall.module.css";

const cols = [5, 8, 7, 7]; // blocks in a row, theme by theme: together they make one plate

export interface WallTheme { name: string; controls: [ref: string, title: string][] }

/**
 * Annex A as a model: one block per control, in its four themes. It lies flat, then tips up as you scroll to it; point
 * at a block, tap it, or move with the arrow keys and it rises and its title is read out. Refs and titles are the
 * published ones (lib/library/iso27001.ts), nothing else of the standard is shown.
 */
export function ControlWall({ themes }: { themes: WallTheme[] }) {
  const all = themes.flatMap((t, ti) => t.controls.map(([ref, title]) => ({ ref, title, ti })));
  const [at, setAt] = useState(8); // A.5.9, the asset inventory
  const root = useRef<HTMLDivElement>(null);
  const now = all[at];
  const go = (e: KeyboardEvent) => {
    const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!d) return;
    e.preventDefault();
    const next = (at + d + all.length) % all.length;
    setAt(next);
    root.current?.querySelector<HTMLElement>(`[data-n="${next}"]`)?.focus({ preventScroll: true });
  };
  let n = -1;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-6">
      <div className="max-lg:contents">
        <div aria-live="polite" className={`${w.read} min-h-[118px] rounded-xl bg-white px-5 py-4 ring-1 ring-slate-200`}>
          <p className="font-mono text-[15px] font-semibold text-indigo-600">A.{now.ref}</p>
          <p key={now.ref} className={`${w.said} mt-1 text-[18px] font-semibold leading-snug tracking-[-0.01em] text-slate-900`}>{now.title}</p>
        </div>
        <ul className="divide-y lg:mt-5 divide-slate-200">
          {themes.map((t, i) => (
            <li key={t.name} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className={`text-[15px] tracking-tight transition-colors duration-150 ${now.ti === i ? "font-semibold text-slate-900" : "text-slate-600"}`}>{t.name}</span>
              <span className="font-mono text-[15px] font-medium tabular-nums text-slate-900">{t.controls.length}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={w.scene}>
        <div ref={root} className={w.plate} role="group" aria-label="The Annex A controls. Use the arrow keys to move." onKeyDown={go}>
          {themes.map((t, ti) => (
            <div key={t.name} className={w.theme} style={{ "--cols": cols[ti] } as CSSProperties}>
              {t.controls.map(([ref, title]) => {
                n++;
                const i = n;
                return (
                  <button
                    key={ref} type="button" data-n={i} aria-label={`A.${ref} ${title}`} aria-pressed={i === at} tabIndex={i === at ? 0 : -1}
                    className={w.block} style={{ "--i": i } as CSSProperties}
                    onPointerEnter={(e) => { if (e.pointerType === "mouse") setAt(i); }} onClick={() => setAt(i)} onFocus={() => setAt(i)}
                  >
                    <span className={w.solid}><i className={w.south} /><i className={w.west} /><b>{ref}</b></span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
