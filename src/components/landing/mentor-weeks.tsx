"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import s from "./mentor-weeks.module.css";

/** The 12 weeks as a path of blocks, four to a session. They light week by week when the section is reached, and each
 *  fourth one, green, rises with a call window on it. Pointing at or tapping a session goes to it. The words are always
 *  all there; with reduced motion or no script the path is simply finished. */
export function MentorWeeks({ sessions }: { sessions: [string, string, string][] }) {
  const [week, setWeek] = useState(12);
  const ref = useRef<HTMLOListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let running = false;
    const step = (w: number) => {
      setWeek(w);
      if (w < 12) timer.current = setTimeout(() => step(w + 1), w && w % 4 === 0 ? 1700 : 300);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) { clearTimeout(timer.current); running = false; setWeek(0); }
        else if (!running && e.intersectionRatio >= 0.35) { running = true; timer.current = setTimeout(() => step(1), 250); }
      },
      { threshold: [0, 0.35] },
    );
    io.observe(ref.current!);
    return () => { clearTimeout(timer.current); io.disconnect(); };
  }, []);

  const go = (w: number) => { clearTimeout(timer.current); setWeek(w); };

  return (
    <ol ref={ref} className={s.path}>
      {sessions.map(([label, title, body], i) => {
        const end = (i + 1) * 4;
        return (
          <li key={label} className={s.part} data-now={week === end || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && go(end)} onClick={() => go(end)}>
            <div aria-hidden className={s.view} style={{ "--part": i } as React.CSSProperties}>
              <div className={s.deck}>
                {[end - 3, end - 2, end - 1, end].map((w) => (
                  <div key={w} className={`${s.block} ${w === end ? s.call : ""}`} data-at={w === week ? "now" : w < week ? "done" : undefined}>
                    <i className={s.left} /><i className={s.right} /><i className={s.top} />
                    <b className={s.front}>{w}</b>
                    {w === end && (
                      <span className={s.screen}>
                        <span><Icon name="user" size={24} /></span>
                        <span><Icon name="user" size={24} /></span>
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-700 text-white text-[15px] font-semibold tabular-nums">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-[17px] font-semibold tracking-tight text-slate-900">{title}</h3>
                <div className="mt-0.5 font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-emerald-700">After {label}</div>
                <p className="mt-2 text-[14px] text-slate-600 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{body}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
