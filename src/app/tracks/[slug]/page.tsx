import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";
import { AccountLink } from "@/components/landing/account-cta";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import { ControlWall, type WallTheme } from "@/components/landing/control-wall";
import { MentorBand } from "@/components/landing/mentor-band";
import s from "@/components/landing/site.module.css";
import { SiteFx } from "@/components/landing/site-fx";
import { Folders, WeekBar } from "@/components/landing/stages";
import { Close } from "@/components/landing/vault";
import { ISO27001 } from "@/lib/library/iso27001";
import { FOUNDATION_PRICE } from "@/lib/billing";

// ============ COURSE CONTENT ============
interface Engagement { code: string; title: string; org: string; standard: string; body: string }
interface Outcome { icon: IconName; title: string; body: string }
interface Course {
  slug: string;
  code: string;
  title: string;
  role: string;
  available: boolean;
  tagline: string;
  /** Short teaser shown on the "coming soon" screen for unreleased tracks. */
  teaser: string;
  /** Paragraphs. */
  overview?: string[];
  level?: string;
  learn?: string[];
  engagements?: Engagement[];
  standards?: string[];
  outcomes?: Outcome[];
  forWho?: string;
}

const COURSES: Record<string, Course> = {
  "grc-101": {
    slug: "grc-101",
    code: "GRC 101",
    title: "Foundations",
    role: "GRC Analyst, 0–2 years",
    available: true,
    tagline: "Learn governance, risk and compliance by doing the actual work: one simulated ISO/IEC 27001 engagement, checked automatically against answer keys, with three one-to-one sessions with a human mentor along the way.",
    teaser: "",
    overview: [
      "GRC 101 takes you from zero to job-ready through one simulated enterprise engagement: you join the GRC team of a simulated BPO in Manila that runs call centres, for 12 weeks and 25 tasks, with worked examples from a second organisation, an EdTech company in Amsterdam.",
      "You don't watch lectures. You do the work of an ISO/IEC 27001 implementation team: scope and gap analysis, risk assessment and treatment, the Statement of Applicability, control testing, internal audit and certification readiness.",
      "Every step is checked automatically against answer keys held on the server. No person grades your work. You sit a Foundation Gate Exam in week 2 and a Final Exam in week 12, complete five Tech Labs, and meet a human mentor one-to-one after weeks 4, 8 and 12 to clear your doubts. Your mentor can read the work you have submitted, to prepare.",
    ],
    level: "Beginner, no prior experience",
    learn: [
      "Write the ISMS scope and rate the requirements of ISO/IEC 27001 clauses 4 to 10 against what an office actually does.",
      "Assess risks, choose treatments and complete the Statement of Applicability for all 93 Annex A controls.",
      "Run control sprints: test evidence for individual controls and record gaps with a next action and an owner.",
      "Make practitioner decisions where more than one answer is defensible, and see the reasoning for each option.",
      "Plan an internal audit, write nonconformity reports and prepare a management review.",
      "Get ready for the Stage 1 and Stage 2 certification audits and answer the auditor's requests.",
    ],
    engagements: [
      {
        code: "Weeks 1–2",
        title: "Foundation: the ISMS, its context and the baseline gap",
        org: "Manila BPO, 5 tasks",
        standard: "ISO/IEC 27001",
        body: "Onboard to the programme, learn the ISO/IEC 27000 family and the ISMS cycle, write the scope and process list, and rate clauses 4 to 10 in a baseline gap analysis.",
      },
      {
        code: "Weeks 3–6",
        title: "Policy, roles, risk, the SoA and support",
        org: "Manila BPO, 8 tasks",
        standard: "Clauses 5 to 7",
        body: "Check the information security policy, assign roles, set the risk method and treat the risks, complete the Statement of Applicability, and cover competence, awareness and documented information.",
      },
      {
        code: "Weeks 7–12",
        title: "Controls, audit and certification readiness",
        org: "Manila BPO, with EdTech worked examples, 12 tasks",
        standard: "Clauses 8 to 10",
        body: "Test access, supplier, incident, physical, technical and change controls in control sprints, measure performance, run the internal audit, hold the management review and prepare for the certification audit.",
      },
    ],
    standards: ["ISO/IEC 27001:2022 (the whole of GRC 101)", "Other standards come in GRC 301 and GRC 501"],
    outcomes: [
      { icon: "file", title: "A real CV", body: "Every completed task compiles into a structured, evidence-backed CV section recruiters can verify." },
      { icon: "ribbon", title: "Credential badges", body: "Earn credential badges as you complete each method category of the track." },
      { icon: "shield", title: "Verifiable certificate", body: "Finish the track to unlock a GRC 101 certificate with a verifiable public link." },
      { icon: "briefcase", title: "Role match", body: "Completed work maps to the duties of real GRC roles, with links to search live openings." },
    ],
    forWho:
      "Career changers and early-career professionals (0–2 years) targeting a GRC Analyst role. No prior experience or certifications required: the track starts from the foundations.",
  },
  "grc-301": {
    slug: "grc-301",
    code: "GRC 301",
    title: "Advanced",
    role: "GRC Specialist, 2–4 years",
    available: false,
    tagline: "",
    teaser:
      "Lead risk assessments and assurance engagements across frameworks, manage third-party risk, and drive remediation to closure. GRC 301 builds directly on the work you complete in GRC 101.",
  },
  "grc-501": {
    slug: "grc-501",
    code: "GRC 501",
    title: "Leadership",
    role: "GRC Leader, 5+ years",
    available: false,
    tagline: "",
    teaser:
      "Set GRC strategy, design the operating model, and report risk posture to the board and executive leadership. GRC 501 is the capstone leadership track of the programme.",
  },
};

// Every one of the 93 is cited by a GRC 101 task (public/desk/sample.json); the counts are the standard's own.
const ANNEX_A: WallTheme[] = ISO27001.groups
  .filter((g) => g.unit === "controls")
  .map((g) => ({ name: g.name, controls: g.items.map((c) => [c.ref.replace("Annex A ", ""), c.title]) }));

const i = (n: number) => ({ "--i": n }) as CSSProperties;

/** A track that is not open yet: the lock from the home page, and what will be behind it. */
function ComingSoon({ course }: { course: Course }) {
  return (
    <main>
      <Close>
        <div className="max-w-[560px]">
          <p className="text-[18px] font-semibold text-[#FFC46B]">Coming soon</p>
          <h1 className={`${s.h1} ${s.in} mt-2`}>{course.code} {course.title}</h1>
          <p className={`${s.in} mt-2 text-[18px] text-[#B4C0E4]`} style={i(1)}>{course.role}</p>
          <p className={`${s.lead} ${s.in}`} style={i(2)}>{course.teaser}</p>
          <div className={`${s.in} mt-7 flex flex-wrap gap-3.5`} style={i(3)}>
            <Link href="/tracks/grc-101" className={s.btn}>Start with GRC 101</Link>
            <Link href="/#tracks" className={`${s.btn} ${s.quiet}`}>Back to tracks</Link>
          </div>
        </div>
      </Close>
    </main>
  );
}

function Track({ course }: { course: Course }) {
  return (
    <main>
      <section className={s.wrap}>
        <div className={s.two}>
          <div>
            <p className={`${s.in} text-[18px] font-semibold text-[#A79BFF]`}>Available now. {course.role}</p>
            <h1 className={`${s.h1} ${s.in} mt-2`} style={{ ...i(1), fontSize: "clamp(46px, 6.2vw, 88px)", lineHeight: 0.98 }}>{course.code} {course.title}</h1>
            <p className={`${s.in} mt-[22px] max-w-[560px] text-[clamp(17px,1.5vw,20px)] text-[#C9D4F3]`} style={{ ...i(2), textWrap: "pretty" }}>{course.tagline}</p>
            <div className={`${s.in} mt-7 flex flex-wrap gap-3.5`} style={i(3)}>
              <AccountLink href={CTA_HREF} className={s.btn}>Start {course.code}</AccountLink>
              <a href="#curriculum" className={`${s.btn} ${s.quiet}`}>See the curriculum</a>
            </div>
          </div>
          <div className={`${s.in} ${s.deck}`} style={i(3)}>
            <div data-glow data-tilt className={`${s.panel} ${s.price}`}>
              <p className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1"><span className={s.num} style={{ color: "#070B1A" }}>{FOUNDATION_PRICE}</span><span className="text-[20px] text-[#1D1746]">USD, one-time payment</span></p>
              <ul>{["14 weeks' access", course.level, "3 one-to-one mentor sessions", "12 weeks and 25 tasks"].map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className={s.slab}>
        <div className={`${s.wrap} ${s.two}`} style={{ alignItems: "start" }}>
          <div>
            <h2 data-decode className={s.h2}>About this course</h2>
            {course.overview?.map((p) => <p key={p} className={`${s.lead} ${s.rise}`}>{p}</p>)}
          </div>
          <div>
            <h2 data-decode className={s.h2}>{"What you'll learn"}</h2>
            <ul className={s.ticked}>{course.learn?.map((l) => <li key={l} className={s.rise}><Icon name="check" size={13} strokeWidth={3.4} />{l}</li>)}</ul>
          </div>
        </div>
      </section>

      <section id="curriculum" className={s.sec}>
        <div className={s.wrap}>
          <h2 data-decode className={s.h2}>Inside the course</h2>
          <p className={s.lead} style={{ marginBottom: 40 }}>One simulated engagement in three stages, 25 tasks in all, every step checked automatically against answer keys.</p>
          <WeekBar />
          <div className={s.worries}>
            {course.engagements?.map((e, n) => (
              <div key={e.code} data-glow className={`${s.panel} ${s.stageCard} ${s.rise}`} style={i(n)}>
                <p className="font-display text-[34px] font-semibold leading-none text-[#A79BFF]">{e.code}</p>
                <h3 className="mt-3.5 text-[22px] font-semibold leading-[1.25]">{e.title}</h3>
                <p className="mt-1.5 font-medium">{e.org}</p>
                <p className={s.body}>{e.body}</p>
                <p className={s.tagged}>{e.standard}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="controls" className={`${s.slab} ${s.violet}`}>
        <div className={s.wrap}>
          <h2 data-decode className={s.h2}>All 93 controls, in one engagement</h2>
          <p className={s.lead} style={{ marginBottom: 32 }}>Annex A of ISO/IEC 27001:2022 lists 93 controls in four themes. GRC 101 works through every one of them in its tasks. Point at a block, or tap it, to see which control it is.</p>
          <ControlWall themes={ANNEX_A} />
        </div>
      </section>

      <MentorBand />

      <section className={s.slab}>
        <div className={s.wrap}>
          <h2 data-decode className={s.h2}>{"What you'll walk away with"}</h2>
          <p className={s.lead}>Everything you complete turns into proof of capability you can show employers.</p>
          <div className={s.worries} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 235px), 1fr))" }}>
            {course.outcomes?.map((o, n) => (
              <div key={o.title} data-glow className={`${s.panel} ${s.worry} ${s.rise}`} style={i(n)}>
                <span className={s.disc}><Icon name={o.icon} size={22} /></span>
                <b>{o.title}</b>
                <p className={s.body} style={{ marginTop: 14 }}>{o.body}</p>
              </div>
            ))}
          </div>
          <Link href="/#features" className={`${s.btn} ${s.quiet} mt-8`}>See every feature</Link>
        </div>
      </section>

      <section className={s.sec}>
        <div className={`${s.wrap} ${s.two}`} style={{ alignItems: "start" }}>
          <div className={s.rise}>
            <h2 data-decode className={s.h2}>{"Who it's for"}</h2>
            <p className={s.lead}>{course.forWho}</p>
          </div>
          <div className={s.rise} style={i(1)}>
            <h2 data-decode className={s.h2}>{"Standards you'll work with"}</h2>
            <ul className={s.ticked}>{course.standards?.map((x) => <li key={x}><Icon name="check" size={13} strokeWidth={3.4} />{x}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className={s.slab}>
        <div className={s.wrap}>
          <h2 data-decode className={s.h2}>Where the track leads next</h2>
          <div className={s.worries}>
            {[COURSES["grc-301"], COURSES["grc-501"]].map((c, n) => (
              <Link key={c.slug} href={`/tracks/${c.slug}`} data-glow className={`${s.panel} ${s.next} ${s.rise}`} style={i(n)}>
                <span className="font-semibold text-[#FFC46B]">Coming soon</span>
                <h3 className="font-display mt-1.5 text-[34px] font-semibold leading-tight">{c.code}</h3>
                <span className="block text-[#EAF0FF]">{c.title}. {c.role}</span>
                <span className={`block ${s.body}`}>{c.teaser}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={`${s.slab} ${s.lavender} ${s.finish}`}>
        <div className={`${s.wrap} ${s.two}`}>
          <div>
            <h2 data-decode className={s.h2big}>{`Ready to start ${course.code}?`}</h2>
            <p className="mt-[18px] text-[20px] text-[#1D1746]">Your first task takes minutes to begin, with no prior experience needed.</p>
            <div className="mt-7 flex flex-wrap gap-3.5">
              <AccountLink href={CTA_HREF} className={`${s.btn} ${s.dark}`}>Start {course.code}</AccountLink>
              <Link href="/#tracks" className={`${s.btn} ${s.light}`}>Back to all tracks</Link>
            </div>
          </div>
          <div aria-hidden><Folders /></div>
        </div>
      </section>
    </main>
  );
}

export function generateStaticParams() {
  return Object.keys(COURSES).map((slug) => ({ slug }));
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = COURSES[slug];
  if (!course) notFound();

  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <Nav active="/#tracks" />
      {course.available ? <Track course={course} /> : <ComingSoon course={course} />}
      <SiteFooter />
      <SiteFx />
    </div>
  );
}
