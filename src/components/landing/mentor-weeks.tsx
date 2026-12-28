"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import site from "./site.module.css";
import s from "./mentor-weeks.module.css";

/** The 12 weeks as a string of lights over three cards, four to a session. They come on week by week when the section is
 *  reached, and at each fourth one a call opens: its card lifts and two people light up on it. Pointing at or tapping a
 *  card goes to it. The words are always all there; with reduced motion or no script the string is simply lit. */
export function MentorWeeks({ sessions }: { sessions: [string, string, string][] }) {
  const [week, setWeek] = useState(12);
  const ref = useRef<HTMLOListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let running = false;
    const step = (w: number) => {
      setWeek(w);
      if (w < 12) timer.current = setTimeout(() => step(w + 1), w && w % 4 === 0 ? 1500 : 260);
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
          <li key={label} data-now={week === end || undefined} data-met={week >= end || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && go(end)} onClick={() => go(end)}>
            <div aria-hidden className={s.string}>
              {[end - 3, end - 2, end - 1].map((w) => <span key={w} className={s.week} data-on={w <= week || undefined}>{w}</span>)}
              <span className={s.call}><i><Icon name="user" size={22} /></i><i><Icon name="user" size={22} /></i></span>
            </div>
            <div data-glow className={`${site.panel} ${s.card}`}>
              <div className={`${site.num} !text-[34px]`}>{label}</div>
              <h3 className={`${site.h3} mt-2.5`}>{title}</h3>
              <p className="mt-1.5 text-[#C2CDEE]" style={{ textWrap: "pretty" }}>{body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
