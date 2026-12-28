"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FLOW } from "./landing-data";
import css from "./sections.module.css";
import { STAGED, useMedia } from "./use-media";

// "How GRC 101 works", drawn as one object beside its five points. Eight sheets are what task T4.1 has you read (its
// first eight inputs, by name), turn over into its steps 1 to 8, and turn again to show the shape of a result
// (landing-data.ts). The words are in the list beside it, so the sheets are aria-hidden. On phones, with reduced
// motion and without script the page shows the plain list (children) instead.

const RESULT = ["Right", "Right", "Missed", "Right", "Wrong", "Right", "Right", "Right"]; // a shape, not anybody's marks
const SAYS: Record<string, string> = { Right: "", Wrong: "with what the key expected", Missed: "with what you left out" };
const CAPTION = [
  `What task ${FLOW.task} has you read: eight of its inputs, by name.`,
  `The same task's steps 1 to 8 of its ${FLOW.steps}.`,
  "The shape of a result. Not a real one.",
];
/** Which face the sheets show while each point is read: the files, the files, the steps, the result, the result. */
const FACE = [0, 0, 1, 2, 2];

export function TaskFlow({ points, children }: { points: [string, string][]; children: ReactNode }) {
  return useMedia(STAGED) ? <Flow points={points} /> : children;
}

function Flow({ points }: { points: [string, string][] }) {
  const list = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const marks = [...list.current!.children];
    const passed = new Set<Element>(); // counted from the moment a point passes the middle of the screen, as in step-story.tsx
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) passed[e.isIntersecting ? "add" : "delete"](e.target);
      setAt(Math.max(0, passed.size - 1));
    }, { rootMargin: "1000000px 0px -50% 0px" });
    marks.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);
  const stage = FACE[Math.min(at, FACE.length - 1)];

  return (
    <div className={css.flow}>
      <ol ref={list} className="m-0 list-none p-0">
        {points.map(([title, body], i) => (
          <li key={title} className={css.flowStep} data-on={at === i}>
            <span aria-hidden className={css.flowNum}>{i + 1}</span>
            <h3 className={css.flowTitle}>{title}</h3>
            <p className={css.flowBody}>{body}</p>
          </li>
        ))}
      </ol>
      <div className={css.flowStage}>
        <div aria-hidden className={css.flowScene}>
          <div className={css.flowTurn} data-stage={stage}>
            {FLOW.reading.map((name, i) => (
              <div key={name} className={css.sheet3} style={{ "--i": i, "--c": (i % 2) - 0.5, "--r": Math.floor(i / 2) - 1.5 } as CSSProperties}>
                <div className={`${css.side} ${css.read}`}><span>Input {i + 1}</span><b>{name}</b><i /><i /><i /></div>
                <div className={`${css.side} ${css.work}`}><span>Step {FLOW.work[i][0]}<em>{FLOW.work[i][1]}</em></span><b>{FLOW.work[i][2]}</b></div>
                <div className={`${css.side} ${css.done}`} data-result={RESULT[i]}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {RESULT[i] === "Right" ? <path d="M3 8.5l3.2 3.2L13 5" /> : <path d="M4 4l8 8M12 4l-8 8" />}
                  </svg>
                  <b>{RESULT[i]}</b><small>{SAYS[RESULT[i]]}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className={css.flowNote}>{CAPTION[stage]}</p>
      </div>
    </div>
  );
}
