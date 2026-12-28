import type { CSSProperties } from "react";
import s from "./site.module.css";

const STAGES: { name: string; weeks: string; bg: string; ink?: string }[] = [
  { name: "Foundation", weeks: "Weeks 1 and 2. Foundation exam in week 2.", bg: "#2C2766" },
  { name: "Policy, roles, risk, the SoA and support", weeks: "Weeks 3 to 6. Mentor call after week 4.", bg: "#5449B4" },
  { name: "Controls, audit and certification readiness", weeks: "Weeks 7 to 12. Mentor calls after weeks 8 and 12, final exam in week 12.", bg: "#A79BFF", ink: "#070B1A" },
];

/** GRC 101's twelve weeks to scale, with its exams and mentor calls under them. */
export function WeekBar() {
  return (
    <div className={s.weeks}>
      <div aria-hidden className={s.lin} />
      <div className={s.bars}>
        {STAGES.map((x) => <div key={x.name} style={{ background: x.bg, color: x.ink }}>{x.name}<small>{x.weeks}</small></div>)}
      </div>
      <div aria-hidden className={`${s.ticks} font-display`}>{Array.from({ length: 12 }, (_, n) => <div key={n}>{n + 1}</div>)}</div>
      <div className={`${s.ticks} text-[#B4C0E4]`} style={{ marginTop: 4 }}>
        <div style={{ gridColumn: "1 / span 2" }}>Foundation exam</div><div style={{ gridColumn: "3 / span 2" }}>Mentor call</div><div style={{ gridColumn: "7 / span 2" }}>Mentor call</div><div style={{ gridColumn: "10 / span 3" }}>Final exam and mentor call</div>
      </div>
    </div>
  );
}

/** The three blocks of GRC 101, as on its own page, as folders standing in a card. */
const BLOCKS: [string, string, number][] = [["Weeks 1–2", "Foundation and the baseline gap", 5], ["Weeks 3–6", "Policy, roles, risk, the SoA and support", 8], ["Weeks 7–12", "Controls, audit and certification readiness", 12]];

export function Folders() {
  return (
    <ul className={s.files}>
      {BLOCKS.map(([weeks, title, tasks], n) => (
        <li key={weeks} style={{ "--i": n } as CSSProperties}><div><span className="text-[#C9C1FF]">{weeks}</span><b>{title}</b><span className="text-[#C9D4F3]">{tasks} tasks</span></div></li>
      ))}
    </ul>
  );
}
