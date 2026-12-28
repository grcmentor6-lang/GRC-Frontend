"use client";

import { useState } from "react";
import s from "./site.module.css";
import r from "./risk-matrix.module.css";

// Five made-up risks on a 5 x 5 matrix; "Apply the controls" moves each to where its control leaves it. Likelihood runs
// right, impact runs up, both 0 to 4. The controls are real Annex A references (lib/library/iso27001.ts).
type Spot = [x: number, y: number];
const RISKS: [name: string, control: string, before: Spot, after: Spot][] = [
  ["Shared passwords", "Access control, A.5.15", [4, 4], [1, 3]],
  ["Phishing", "Awareness training, A.6.3", [4, 2], [2, 1]],
  ["Unpatched servers", "Vulnerability management, A.8.8", [3, 3], [1, 2]],
  ["Supplier breach", "Supplier security, A.5.19", [2, 4], [0, 3]],
  ["Lost laptop", "Endpoint security, A.8.1", [2, 1], [1, 0]],
];
const rate = ([x, y]: Spot) => { const v = (x + 1) * (y + 1); return v >= 15 ? "High" : v >= 6 ? "Medium" : "Low"; };

export function RiskMatrix() {
  const [treated, setTreated] = useState(false);
  return (
    <div className={s.two}>
      <div>
        <h2 data-decode className={s.h2}>See a threat. Pick the control that treats it.</h2>
        <p className={s.lead}>In weeks 3 to 6 you set the risk method, assess the risks and choose a treatment for each, then link them to controls in the Statement of Applicability.</p>
        <ol className="mt-6 grid gap-2">
          {RISKS.map(([name, control, before, after], i) => (
            <li key={name} className={r.risk} data-rate={rate(treated ? after : before)}>
              <i>{i + 1}</i><span className="flex-1 font-semibold">{name}</span>
              <span key={String(treated)} className={r.says}>{treated ? control : rate(before)}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setTreated(!treated)} aria-pressed={treated} className={`${s.btn} mt-6`}>{treated ? "Show the risks untreated" : "Apply the controls"}</button>
      </div>
      <div className={s.rise}>
        <div role="img" aria-label={treated ? "Risk matrix after treatment. No risk is rated high." : "Risk matrix before treatment. Four of the five risks are rated high."} className={r.grid}>
          {Array.from({ length: 25 }, (_, k) => <span key={k} data-rate={rate([k % 5, 4 - Math.floor(k / 5)])} className={r.cell} style={{ "--i": (k % 5) + Math.floor(k / 5) } as React.CSSProperties} />)}
          {RISKS.map(([name, , before, after], i) => {
            const at = treated ? after : before;
            return <span key={name} aria-hidden data-rate={rate(at)} className={r.dot} style={{ "--x": at[0], "--y": 4 - at[1], "--i": i } as React.CSSProperties}>{i + 1}</span>;
          })}
        </div>
        <div className="mx-auto mt-3 flex max-w-[520px] justify-between gap-4 text-[15px] text-[#B4C0E4]"><span>Likelihood rises to the right</span><span className="text-right">Impact rises upwards</span></div>
        <p className="mx-auto mt-1 max-w-[520px] text-[15px] text-[#B4C0E4]">An illustrated example, not data from a real organisation.</p>
      </div>
    </div>
  );
}
