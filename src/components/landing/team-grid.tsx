import { TEAM } from "./team";
import s from "./site.module.css";

export function TeamGrid() {
  return (
    <ul className={s.team}>
      {TEAM.map(([slug, name, role], i) => (
        <li key={slug} className={s.rise} style={{ "--i": i % 5 } as React.CSSProperties}>
          <div className={s.face}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/team/${slug}.jpg`} alt={name} width={440} height={440} loading="lazy" />
          </div>
          <div className="mt-4 text-[18px] font-semibold leading-[1.3]">{name}</div>
          <div className="text-[16px] leading-[1.35] text-[#B4C0E4]">{role}</div>
        </li>
      ))}
    </ul>
  );
}
