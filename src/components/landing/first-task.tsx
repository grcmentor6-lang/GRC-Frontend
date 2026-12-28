"use client";

import { useEffect, useRef, useState } from "react";
import { isStill } from "./site-fx";
import s from "./site.module.css";
import t from "./first-task.module.css";

// The start of GRC 101, played on a small desk (owner's landing design, 28 Dec 2026): task F1.1's onboarding record with
// two wrong values, then its first decision. Names, values and the three verdicts are the live task's own words. The
// answers shown are the ones the task itself teaches in week 1. It plays while it is in view; picking an option stops it.
const STEPS = ["Spot the wrong home office", "Correct the task owner", "Check your answers", "Make your first decision"];
const OPTIONS: [string, string, string][] = [
  ["A", "Share it but change the password later", "Not the best option. Changing the password later does not undo it. While they are signed in, everything they do is recorded as yours."],
  ["B", "Share it just for today", "Not the best option. There is no safe short share. One day is enough for someone else's work to be recorded as yours."],
  ["C", "Refuse and tell the programme office with \u201cReport a problem\u201d", "Best option. Your account is personal. Refusing keeps it that way, and reporting lets the programme office deal with the request."],
];
/** Where the pointer rests at each beat: percent of the desk's width, px from its top. */
const POINTER: [number, number][] = [[78, 470], [70, 212], [70, 212], [74, 374], [74, 374], [24, 482], [60, 300], [56, 400]];
const LAST = 7;

export function FirstTask() {
  const [beat, setBeat] = useState(0);
  const [mine, setMine] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Nothing plays: show the record found and fixed.
      const id = setTimeout(() => setBeat(5));
      return () => clearTimeout(id);
    }
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: 0.4 });
    io.observe(ref.current!);
    const id = setInterval(() => { if (seen.current && !isStill()) setBeat((b) => Math.min(b + 1, LAST)); }, 1700);
    return () => { io.disconnect(); clearInterval(id); };
  }, []);

  const picked = mine ?? (beat >= LAST ? "C" : null);
  const step = beat <= 2 ? 0 : beat <= 4 ? 1 : beat <= 5 ? 2 : 3;
  const checked = beat >= 5;
  const rows: [string, string, string | false][] = [
    ["Org A name", "Corvane Customer Solutions", checked && t.good],
    ["Org A home office", beat >= 2 ? "Manila, Philippines" : "Warsaw, Poland", beat >= 2 ? t.good : beat >= 1 && t.bad],
    ["Org B name", "Corlio Learning Systems", checked && t.good],
    ["Org B home office", "Amsterdam, Netherlands", checked && t.good],
    ["Task owner of F1.2", beat >= 4 ? "Policy & Governance Analyst" : "Cybersecurity Program Manager", beat >= 4 ? t.good : beat >= 3 && t.bad],
    ["Start date", "05-OCT-2026", checked && t.good],
  ];
  const [x, y] = POINTER[beat];

  return (
    <div className={s.two}>
      <div>
        <h2 data-decode className={s.h2}>This is your first task</h2>
        <p className={s.lead}>Task F1.1, week 1. The programme office filled in your onboarding record, and two values are wrong. Find them, fix them, then make your first judgement call.</p>
        <ol className={t.steps}>
          {STEPS.map((x, k) => <li key={x} data-at={k === step ? "now" : k < step ? "done" : undefined}><i>{k + 1}</i>{x}</li>)}
        </ol>
        <button type="button" onClick={() => { setBeat(0); setMine(null); }} className={`${s.btn} mt-5`}>Replay the task</button>
      </div>
      <div className={s.rise}>
        <div ref={ref} className={t.desk}>
          <div className={t.top}><span className="truncate font-semibold">F1.1 Onboarding to the ISMS programme</span><span className="shrink-0">Week 1 of 12</span></div>
          {beat <= 5 ? (
            <div key="file" className={t.view}>
              <div className="flex h-[76px] flex-col justify-center"><div className="text-[18px] font-semibold">Onboarding record, Assignment</div><div className="text-[14px] text-[#4B4F78]">Check each value against My Organisation</div></div>
              {rows.map(([k, v, tone]) => (
                <div key={k} className={t.row}><span className="text-[#4B4F78]">{k}</span><span className={`${t.val} ${tone || ""}`}><span key={v}>{v}</span></span></div>
              ))}
              <div className="flex items-center gap-3.5 border-t border-[#DDE0F2] pt-4">
                <span className={t.check} style={checked ? { background: "#0B6B45" } : undefined}>{checked ? "Checked" : "Check my answers"}</span>
                <span className="font-semibold leading-tight text-[#0B6B45]">{checked && "You found all 2 values that were wrong."}</span>
              </div>
            </div>
          ) : (
            <div key="decision" className={`${t.view} pt-[22px]`}>
              <div className="text-[19px] font-semibold leading-[1.35]">A colleague asks for your login so they can finish a step for you while you are offline</div>
              <p className="mb-3.5 mt-2.5 text-[#4B4F78]">Your account is in your name. Every step made in it is recorded as your work, and auditors rely on those records.</p>
              {OPTIONS.map(([l, words]) => (
                <button key={l} type="button" aria-pressed={picked === l} onClick={() => setMine(l)} className={`${t.opt} ${picked === l ? (l === "C" ? t.good : t.bad) : ""}`}><b>{l}</b><span>{words}</span></button>
              ))}
              <p aria-live="polite" className={`mt-4 font-semibold ${picked === "C" ? "text-[#0B6B45]" : picked ? "text-[#8A3B00]" : "text-[#4B4F78]"}`}>{OPTIONS.find(([l]) => l === picked)?.[2] ?? "What do you do?"}</p>
            </div>
          )}
          <span aria-hidden className={t.cursor} style={{ "--x": `${x}cqw`, "--y": `${y}px`, opacity: mine ? 0 : 1 } as React.CSSProperties}>
            {beat > 0 && <i key={beat} />}
            <svg viewBox="0 0 24 24" width="28" height="28"><path d="M4 2l15 11-7 1-3.500 7z" fill="#16152B" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </span>
        </div>
      </div>
    </div>
  );
}
