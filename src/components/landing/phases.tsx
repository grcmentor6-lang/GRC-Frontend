"use client";

import { useEffect, useState } from "react";
import s from "./site.module.css";
import p from "./phases.module.css";

// Who leads each phase of a university partnership (owner's landing design; the same seven phases as /universities).
type Phase = { name: string; who: string; uni: string; grc: string; out: string };
const U = "Your university leads", G = "grcmentor leads";
const PHASES: Phase[] = [
  { name: "University approval", who: U, uni: "Routes the proposal through its authorities and approves it.", grc: "Sends a tailored proposal and confirms the commercial terms.", out: "An approved partnership" },
  { name: "Cohort planning", who: "Shared", uni: "Names a point of contact and brings the academic calendar.", grc: "Fits the 12-week schedule and communication plan around it.", out: "An agreed cohort schedule" },
  { name: "Student outreach", who: U, uni: "Tells eligible students through official channels and supports information sessions.", grc: "Provides approved material to circulate.", out: "Students who know about the programme" },
  { name: "Enrolment and onboarding", who: G, uni: "Shares its referral link with students.", grc: "Registers and onboards students, and gives each one access.", out: "Enrolled students with access" },
  { name: "GRC 101 delivery", who: G, uni: "Nothing to teach, mark or mentor.", grc: "Delivers 25 tasks, 13 control sprints and 5 Tech Labs over 12 weeks, with every step checked.", out: "Students who have completed the programme" },
  { name: "Assessment and interview", who: G, uni: "No action needed.", grc: "Interviews students being considered for GRC Department.", out: "A shortlist of students" },
  { name: "Cohort review", who: G, uni: "Receives the results and the plan for the next cohort.", grc: "Reviews outcomes, validates enrolments and calculates the incentive.", out: "An incentive statement and next-cohort plan" },
];
const LAST = PHASES.length - 1;

export function Phases() {
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(false);
  const now = PHASES[at];

  useEffect(() => {
    if (!walking) return;
    const id = setTimeout(() => { setAt(at + 1); if (at + 1 >= LAST) setWalking(false); }, 2400);
    return () => clearTimeout(id);
  }, [walking, at]);

  const cells: [string, string][] = [["Your university", now.uni], ["grcmentor", now.grc], ["What you have at the end", now.out]];
  return (
    <div data-glow className={`${s.panel} ${s.rise} mt-11 p-[clamp(20px,3vw,40px)]`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-[clamp(22px,2.2vw,28px)] font-semibold leading-tight">Who leads each phase of a partnership</h3>
        <button type="button" onClick={() => { if (!walking) setAt(0); setWalking(!walking); }} className={`${s.btn} ${s.light} !min-h-11 !px-[22px] !py-2.5 !text-[16px]`}>{walking ? "Stop here" : "Walk through it"}</button>
      </div>
      <div className={p.line}>
        <div aria-hidden className={p.track}><i style={{ transform: `scaleX(${at / LAST})` }} /></div>
        {PHASES.map((x, k) => (
          <button key={x.name} type="button" aria-pressed={k === at} aria-label={`Phase ${k + 1}: ${x.name}`} data-done={k <= at || undefined} onClick={() => { setWalking(false); setAt(k); }} className={p.stop}><i>{k + 1}</i><span>{x.name}</span></button>
        ))}
      </div>
      <div aria-live="polite" className={p.now} key={at}>
        <div style={{ "--i": 0 } as React.CSSProperties}><div className="text-[#B4C0E4]">{now.name}</div><div className="mt-1 text-[25px] font-semibold leading-[1.2]">{now.who}</div></div>
        {cells.map(([h, words], i) => <div key={h} style={{ "--i": i + 1 } as React.CSSProperties}><div className="font-semibold">{h}</div><div className="mt-1 text-[#C2CDEE]">{words}</div></div>)}
      </div>
    </div>
  );
}
