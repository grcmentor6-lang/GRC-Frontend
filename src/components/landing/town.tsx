import { TOWN } from "./town-art";
import t from "./town.module.css";

/** The twelve industries as one street (owner's landing design, 28 Dec 2026). A light runs along the kerb and each
 *  building's windows come on as it passes; the two GRC 101 works in stay lit. */
export function Town({ notes = ["You work here in GRC 101", "Your worked examples come from here"] }: { notes?: string[] }) {
  return (
    <ul className={t.town}>
      {TOWN.map(([name, art], k) => (
        <li key={name} className={`${t.building} ${k < 2 ? t.here : ""}`} style={{ "--k": k } as React.CSSProperties}>
          <svg aria-hidden viewBox="0 -14 200 230" dangerouslySetInnerHTML={{ __html: art }} />
          <div className={t.kerb} />
          <div className={t.name}>{name}</div>
          {k < 2 && <div className={t.note}>{notes[k]}</div>}
        </li>
      ))}
    </ul>
  );
}
