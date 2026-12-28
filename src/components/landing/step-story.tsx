"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { STORY } from "./landing-data";
import css from "./landing.module.css";
import { STAGED, useMedia } from "./use-media";

// One real task step, told in four parts as the visitor scrolls: the brief, the evidence, the answer asked for, the
// check. It is a picture of step 2 of F1.1 (landing-data.ts, generated from the course content), not a live step. No
// option is ever marked: the answer lives in the server's key, and the stamp only says the answer was checked.
// On a desktop with motion allowed the stage is pinned and plays in four parts; everywhere else (phones, reduced
// motion, no script) the same content is laid out whole, in order. Which part is showing comes from four sentinels and
// an IntersectionObserver, so there is no scroll listener and the page's CSS zoom does not matter.

const STEPS: [string, string][] = [
  ["The brief", "A situation from the first task of week 1."],
  ["The evidence", "What the step has you read before you answer."],
  ["Your answer", "Three options. You pick one."],
  ["Checked at once", "Against the answer key, when you ask."],
];

const i = (n: number) => ({ "--i": n }) as CSSProperties;
const muted = "text-[#aeabdf]";
const choice = `${css.choice} flex min-h-11 items-center gap-2.5 rounded-md border border-[#4a45a8] px-3 py-2 text-[14px] leading-[1.4] text-[#e8e7fb]`;
const dot = <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#8f8cc9]" />;
const mono = "font-mono text-[13px]";

export function StepStory({ wrap }: { wrap: string }) {
  const wide = useMedia(STAGED);
  const [fits, setFits] = useState(false);
  const [stage, setStage] = useState(0);
  const sentinels = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const staged = wide && fits;

  // Pin only when the whole step fits the stage. Both heights are read the same way, so the page zoom cancels out.
  useEffect(() => {
    if (!wide || !probe.current || !body.current) return;
    const check = () => setFits(body.current!.getBoundingClientRect().height + 32 <= probe.current!.getBoundingClientRect().height);
    const ro = new ResizeObserver(check);
    ro.observe(body.current);
    ro.observe(probe.current);
    check();
    return () => ro.disconnect();
  }, [wide]);

  useEffect(() => {
    if (!staged || !sentinels.current) return;
    const marks = [...sentinels.current.children];
    // a mark counts from the moment it passes the middle of the screen, however far above it now is: the reader can
    // jump clean over the story from the bar and find it finished when scrolling back up
    const passed = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) passed[e.isIntersecting ? "add" : "delete"](e.target);
        setStage(Math.max(0, passed.size - 1));
      },
      { rootMargin: "1000000px 0px -50% 0px" },
    );
    marks.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, [staged]);

  return (
    <section id="task-step" className={`${css.story} ${staged ? css.staged : ""} scroll-mt-20`}>
      <div ref={probe} aria-hidden className={css.probe} />
      <div className={css.track}>
        <div ref={sentinels} aria-hidden className={css.sentinels}><div /><div /><div /><div /></div>
        <div className={css.pin} data-stage={staged ? stage : undefined}>
          <div className={`${wrap} ${css.stageInner}`}><div ref={body}>
            <h2 className={`${css.display} m-0 text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-white md:text-[38px]`}>One step, start to finish</h2>
            <p className={`${css.short} mt-3 max-w-[62ch] text-[16px] leading-[1.6] text-[#bdbbe6]`}>
              This is step {STORY.step} of {STORY.task}, the first task of week 1. Every task is a short run of steps like it.
            </p>

            <ol className="m-0 mt-7 grid list-none grid-cols-2 gap-x-6 gap-y-5 p-0 md:grid-cols-4">
              {STEPS.map(([label, line], n) => (
                <li key={label} className={css.step} data-on={!staged || stage >= n} aria-current={staged && stage === n ? "step" : undefined}>
                  {label}
                  <span className={`${css.short} mt-1 block text-[13px] font-normal leading-[1.5] ${muted}`}>{line}</span>
                </li>
              ))}
            </ol>

            <figure className="m-0 mt-7">
              <div className={css.row}>
                {/* Blank cards of the field behind the brief while it stands alone. They leave when the evidence arrives. */}
                {staged && [-2, -1, 1, 2].map((n) => (
                  <div key={n} aria-hidden style={i(n)} className={css.deck}>
                    <i style={{ width: "30%", height: 14 }} /><i style={{ width: "70%", height: 12 }} /><i style={{ width: "86%" }} /><i style={{ width: "58%" }} /><i style={{ width: "74%" }} /><i style={{ width: "48%" }} />
                  </div>
                ))}

                <div className={`${css.card} ${css.brief}`}>
                  <div className="flex items-center justify-between gap-3 border-b border-[#37338a] px-5 py-3">
                    <span className={`rounded-md border border-[#4a45a8] bg-[#171540] px-2 py-1 font-medium text-white ${mono}`}>{STORY.task}</span>
                    <span className={`${mono} ${muted}`}>Step {STORY.step} of {STORY.steps}, a decision</span>
                  </div>
                  <div className="px-5 pb-5 pt-4">
                    <p className={`m-0 text-[13px] ${muted}`}>{STORY.taskTitle}</p>
                    <p className="m-0 mt-2 text-[18px] font-semibold leading-[1.35] text-white" style={{ textWrap: "pretty" }}>{STORY.question}</p>
                    <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 border-t border-[#37338a] pt-4 text-[13px]">
                      <dt className={muted}>Task owner</dt><dd className="m-0 font-mono text-[#e8e7fb]">{STORY.owner}</dd>
                      <dt className={muted}>For</dt><dd className="m-0 font-mono text-[#e8e7fb]">Org A, Manila</dd>
                    </dl>
                  </div>
                </div>

                <div className={`${css.card} ${css.evidence}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[#37338a] px-5 py-3">
                    <span className="text-[15px] font-medium text-white">What this step reads from</span>
                    <span className={`${mono} ${muted}`}>2 sources, 1 key result</span>
                  </div>
                  <ol className="m-0 list-none px-5 py-1">
                    {([
                      [STORY.doc, STORY.docTitle, `Section ${STORY.docSection}`],
                      [STORY.artefact, "The undertaking", "You read and sign it in the next step"],
                      ["KR2", "The key result this step counts towards", STORY.keyResult.replace(/^KR2: /, "")],
                    ] as const).map(([code, name, line], n) => (
                      <li key={code} style={i(n)} className={`${css.evRow} grid gap-x-4 gap-y-0.5 border-b border-[#37338a] py-3 last:border-b-0 sm:grid-cols-[112px_minmax(0,1fr)]`}>
                        <span className={`${mono} text-[#c7d2fe]`}>{code}</span>
                        <span className="min-w-0">
                          <span className="block text-[15px] text-white">{name}</span>
                          <span className={`block text-[13px] leading-[1.5] ${muted}`}>{line}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className={css.answer}>
                  <p className={`m-0 text-[13px] ${muted}`}>Choose one</p>
                  <ul aria-label="The three options" className="m-0 mt-2 grid list-none gap-2 p-0">
                    {STORY.options.map((o, n) => <li key={o} style={i(n)} className={choice}>{dot}{o}</li>)}
                  </ul>
                  <div className="mt-6">
                    <span className={`${css.stamp} font-mono text-[13px]`}>Checked against the answer key</span>
                    <p className={`${css.score} m-0 mt-4 text-[14px] leading-[1.6] text-[#e8e7fb]`}>
                      You see the best option and why, with the reason and the consequence of each of the three.
                    </p>
                  </div>
                </div>
              </div>

              <figcaption className={`mt-6 max-w-[110ch] border-t border-[#2f2b66] pt-4 text-[13px] leading-[1.6] ${muted}`}>
                This is a picture of a real step, not the live task, so nothing here can be clicked and no option is marked. The organisation
                is simulated, and each learner sees their own name for it.
              </figcaption>
            </figure>
          </div></div>
        </div>
      </div>
    </section>
  );
}
