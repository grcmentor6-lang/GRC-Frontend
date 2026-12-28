"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { isStill } from "./site-fx";
import s from "./site.module.css";
import b from "./benefits.module.css";

// The eight benefits (owner's landing design, 28 Dec 2026). Words are the Features page's own; the screens are the
// platform's, public/features. Lines `list` stand in where there is no screen to show.
type Pair = [string, string];
type Benefit = { win: string; tab: string; says: string; h: string; p: string; li: Pair[]; note: string; img?: [src: string, w: number, h: number, alt: string]; list?: { h: string; rows: Pair[] }; link?: boolean };

const BENEFITS: Benefit[] = [
  {
    win: "Hands-on GRC experience", tab: "Engagements",
    says: "Hi, I am Mentor. No job yet? You'll work through a full ISO/IEC 27001 project and hand in what a real GRC analyst would.",
    h: "Get GRC experience before your first job",
    p: "Work through an ISO/IEC 27001 implementation for simulated organisations, like a customer-care office or an EdTech platform, and hand in the deliverables a GRC analyst would.",
    li: [["Solves the experience gap:", "real workflows, without needing a job first."], ["Clear skills:", "each step names the skill area and competency it builds."], ["Real deliverables:", "scope statements, gap analyses, decision logs."]],
    note: "For example: write the ISMS scope statement with its process owners, explain your choices in the decision log, and hand both in.",
    img: ["engagement-mapping", 1276, 1088, "Completed engagement steps with skill area, competency and the deliverables handed in"],
  },
  {
    win: "A score on every task", tab: "Scored tasks",
    says: "Submit a task and your score comes straight back, out of 100. You always know where you stand.",
    h: "Know exactly how good your work is",
    p: "Submit a task on the Working Desk and its score is released straight away: the share of your decisions, Inbox replies and checked rows that match the answer key, out of 100.",
    li: [["Instant, consistent feedback:", "no waiting, no guessing."], ["Clear targets:", "65 to count, an 85 average with none below 75 for distinction."], ["Track progress:", "tasks submitted, badges earned, distinctions."]],
    note: "For example: submit F2.2, see a score of 81, and know which tasks to push to reach distinction.",
    img: ["scored-tasks", 1600, 790, "Badges page with counters for badges earned, distinctions and tasks submitted, and the scoring rules"],
  },
  {
    win: "Nine skills you can prove", tab: "Method badges",
    says: "Nine badges, nine families of GRC work. You earn each one through your scored tasks, so you can back it up.",
    h: "From keyword confusion to nine skills you can prove",
    p: "Each badge is one family of GRC work, earned automatically from your scored tasks. Earn all nine and you get the GRC 101 Method Portfolio capstone.",
    li: [["Assess and govern:", "Assessment & Analysis, Governance & Risk, Regulatory Requirements."], ["Map, document, test:", "Compliance Mapping & Audit, Process Documentation, Control Testing."], ["Communicate and assure:", "Security Communication, Third-Party Risk, Quality Assurance."]],
    note: "A badge is earned when all its tasks are submitted with a score of 65 or more.",
    img: ["badges", 1600, 791, "The nine method badges and the capstone portfolio badge"],
  },
  {
    win: "A CV that builds itself", tab: "My CV",
    says: "Do the work and your CV writes itself. Every line on it points to something you handed in.",
    h: "A CV that builds itself as you work",
    p: "Your deliverables are compiled into a CV with a professional summary, knowledge areas, badge progress and an engagement timeline. Download it or share a link.",
    li: [["Words recruiters recognise:", "such as \u201cbaseline gap analysis of clauses 4\u201310\u201d."], ["Always up to date:", "auto-synced from your submitted work."], ["Honest and specific:", "labelled as simulated engagements, every claim backed by a deliverable."]],
    note: "Before an interview, use your engagement timeline to answer \u201ctell me about a gap analysis you've done\u201d.",
    img: ["cv", 1536, 1199, "My CV page, synced from the learner's work, with summary, knowledge areas and badges"],
  },
  {
    win: "Roles that match your work", tab: "Matching jobs",
    says: "I'll show you which entry-level roles your work already fits, then you can search live openings in one click.",
    h: "See which GRC roles your work already backs",
    p: "Common entry-level GRC roles, each with the duties job posts usually list, matched to the tasks you've submitted. One click searches live openings on LinkedIn or Indeed.",
    li: [["Ends the scroll-and-guess:", "know which roles fit before you open LinkedIn."], ["A match score for every role:", "from \u201cNot started\u201d to strong matches at 80 and over."], ["\u201cWhy this match\u201d:", "see the duties behind the score, then save roles to come back to."]],
    note: "These are role profiles, not vacancies. grcmentor links you to live openings on job sites.",
    img: ["matching-jobs", 1600, 776, "Matching jobs page with match scores for GRC Analyst, Policy and Governance Analyst and other roles"],
  },
  {
    win: "Lead Implementer practice", tab: "Lead Implementer",
    says: "Scope, risk, controls, audit: your tasks are the Lead Implementer topics, so you prepare for the exam as you go.",
    h: "Prepare for ISO/IEC 27001 Lead Implementer while you work",
    p: "GRC 101 takes a management system from scope to certification readiness. The Lead Implementer topics are built into your tasks, so you practise the role and its exam by doing the work.",
    li: [["Learn by implementing:", "the topics are your tasks, not extra reading."], ["Practice for the exam", "comes with the track."], ["The standard employers name:", "every role in Matching jobs lists ISO/IEC 27001:2022."]],
    note: "The Lead Implementer certificate itself is awarded by an accredited exam body, not by grcmentor.",
    list: { h: "Lead Implementer topics in GRC 101", rows: [["ISMS scope", "Scope statement, boundaries, process owners"], ["Risk assessment and treatment", "Risk register, treatment plan, acceptance"], ["Statement of Applicability", "Risks mapped to 93 Annex A controls"], ["Internal audit", "Audit programme and nonconformities"], ["Certification readiness", "Answering a certification body's findings"]] },
  },
  {
    win: "A certificate anyone can verify", tab: "Certificate",
    says: "Finish all 25 tasks, pass the exams and the certificate is yours. Anyone can scan its QR code to check it.",
    h: "Finish with a credential anyone can verify",
    p: "Submit all 25 tasks and pass the timed exams to earn the Foundation Programme certificate, with your scores, a credential ID and a QR code that links to a verification page.",
    li: [["Shows real numbers:", "tasks, average score and exam results."], ["Verifiable in seconds:", "credential ID and QR code."], ["Valid for three years", "from the issue date."]],
    note: "A grcmentor training credential, not an ISO/IEC 27001 certification, and not issued or endorsed by ISO, IEC or any accreditation body.",
    img: ["certificate", 1586, 1310, "Sample grcmentor Certificate of Completion with scores, credential ID and QR code"],
  },
  {
    win: "Eligible for a paid internship", tab: "GRC Department",
    says: "Complete the mentorship and you're eligible for a paid internship at GRC Department, working for live clients.",
    h: "Finish the mentorship, then step into live GRC work",
    p: "Once you complete GRC 101, you are eligible for a paid, six-month internship at GRC Department, which delivers remote GRC work for live clients.",
    li: [["Paid:", "you earn while you build experience."], ["Live client work:", "the next step after simulated organisations."], ["Room to grow:", "interns can be considered for further engagement."]],
    note: "Being eligible is not a guaranteed place. It depends on interview, selection and open places.",
    list: { h: "Your route to the internship", rows: [["Complete GRC 101", "The 12-week mentorship on grcmentor"], ["Interview", "Meet GRC Department"], ["Join the paid internship", "Six months on live client work"], ["Look ahead", "Be considered for further engagement"]] },
    link: true,
  },
];

export function Benefits({ children }: { children: React.ReactNode }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const f = BENEFITS[at];

  // The clock only runs while the section is on screen.
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-off", !e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Mentor's eyes follow the pointer.
  const watch = (e: React.PointerEvent<HTMLElement>) => {
    const bot = e.currentTarget.querySelector<SVGElement>("[data-bot]");
    if (!bot || e.pointerType === "touch" || isStill()) return;
    const r = bot.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 3, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 120);
    bot.style.setProperty("--ex", `${((x / d) * 6 * k).toFixed(1)}px`);
    bot.style.setProperty("--ey", `${((y / d) * 4 * k).toFixed(1)}px`);
  };

  return (
    <section id="features" ref={ref} onPointerMove={watch} data-off="" className={`${s.slab} ${s.lavender} ${b.root}`}>
      <div className={s.wrap} style={{ maxWidth: 1400 }}>
        <h2 data-decode className={s.h2} style={{ fontSize: "clamp(38px, 5.6vw, 84px)", lineHeight: 1, letterSpacing: "-0.025em" }}>What you walk away with</h2>
        <p className={s.lead} style={{ fontSize: "clamp(18px, 1.6vw, 22px)" }}>Eight benefits that take you from student to job-ready. The screenshots are from the real grcmentor platform.</p>
        <div className={b.grid}>
          <div role="group" aria-label="Benefits" className={b.tabs} style={{ "--at": at } as React.CSSProperties}>
            <span aria-hidden className={b.plate} />
            {BENEFITS.map((x, i) => (
              <button key={x.tab} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setAuto(false); }} className={b.tab}>
                <b>{x.win}</b>{x.tab}
                {i === at && auto && <span aria-hidden className={b.bar} onAnimationEnd={() => setAt((at + 1) % BENEFITS.length)} />}
              </button>
            ))}
          </div>
          <div className="min-w-0">
            <div className={b.mentor}>
              <Bot key={at} />
              <div className={b.say}>
                <div className="text-[16px] font-semibold text-[#3A2FB0]">Mentor, your GRC mentor</div>
                <p key={at}>{f.says.split(" ").map((w, i) => <span key={i} className={b.word} style={{ "--w": i } as React.CSSProperties}>{w} </span>)}</p>
              </div>
            </div>
            <div data-glow data-tilt className={`${b.stage} ${s.stage}`}>
              <div key={`scan${at}`} aria-hidden className={b.scan}><i /></div>
              {f.img ? (
                <div className={b.tilt}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img key={f.img[0]} src={`/features/${f.img[0]}.webp`} width={f.img[1]} height={f.img[2]} alt={f.img[3]} loading="lazy" className={b.shot} />
                </div>
              ) : (
                <div key={f.tab} className={b.rows}>
                  <div className="text-[clamp(20px,1.8vw,24px)] font-semibold">{f.list!.h}</div>
                  <ul className="mt-3">
                    {f.list!.rows.map(([a, c], i) => (
                      <li key={a} style={{ "--i": i } as React.CSSProperties}><span className="text-[18px] font-semibold">{a}</span><span className="text-[#C9D4F3]">{c}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div key={`told${at}`} className={b.told}>
              <div>
                <h3 className="text-[clamp(24px,2.2vw,32px)] font-semibold leading-[1.18] text-[#070B1A]" style={{ textWrap: "balance" }}>{f.h}</h3>
                <p className="mt-2.5" style={{ textWrap: "pretty" }}>{f.p}</p>
              </div>
              <div>
                <ul>
                  {f.li.map(([a, c]) => (
                    <li key={a} className="flex gap-3 py-[9px]">
                      <span aria-hidden className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#070B1A] text-[#C9C1FF]"><Icon name="check" size={13} strokeWidth={3} /></span>
                      <span><b className="font-semibold text-[#070B1A]">{a}</b> {c}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 text-[16px]">{f.note}</p>
                {f.link && <a href="https://grcdepartment.com" className={s.link}>Visit grcdepartment.com</a>}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

function Bot() {
  return (
    <svg data-bot className={b.bot} role="img" aria-label="Mentor, a friendly robot with a shield for a body" viewBox="0 0 150 150">
      <path d="M75 24V11" stroke="#1D1746" strokeWidth="4" /><circle cx="75" cy="8" r="6" fill="#EAF0FF" />
      <path d="M44 101C31 104 26 114 28 126" fill="none" stroke="#3A2FB0" strokeWidth="9" strokeLinecap="round" />
      <g className={b.wave}><path d="M106 101C120 101 129 94 133 81" fill="none" stroke="#3A2FB0" strokeWidth="9" strokeLinecap="round" /><circle cx="133" cy="79" r="8" fill="#EAF0FF" /></g>
      <path d="M45 94H105V116C105 132 92 141 75 147C58 141 45 132 45 116Z" fill="#EAF0FF" /><path d="M62 115l10 10 17-18" fill="none" stroke="#3A2FB0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="19" y="43" width="14" height="24" rx="5" fill="#3A2FB0" /><rect x="117" y="43" width="14" height="24" rx="5" fill="#3A2FB0" />
      <rect x="27" y="22" width="96" height="67" rx="20" fill="#EAF0FF" /><rect x="37" y="33" width="76" height="45" rx="13" fill="#0B1130" />
      <g className={b.gaze}><g className={b.eyes}><ellipse cx="59" cy="50" rx="6" ry="8" fill="#C4BBFF" /><ellipse cx="91" cy="50" rx="6" ry="8" fill="#C4BBFF" /></g></g>
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} className={b.mouth} x={61 + k * 6} y="67" width="4" height="4" rx="1.5" fill="#C4BBFF" style={{ animationDelay: `${-k * 0.07}s` }} />)}
    </svg>
  );
}
