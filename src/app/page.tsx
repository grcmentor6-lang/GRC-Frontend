import Link from "next/link";
import { AccountLink } from "@/components/landing/account-cta";
import { Benefits } from "@/components/landing/benefits";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import { Cohort } from "@/components/landing/cohort";
import { DemoVideo } from "@/components/landing/demo-video";
import { Faq, type FaqEntry } from "@/components/landing/faq";
import { FirstTask } from "@/components/landing/first-task";
import { Hall } from "@/components/landing/hall";
import { MentorBand } from "@/components/landing/mentor-band";
import { Phases } from "@/components/landing/phases";
import { RiskMatrix } from "@/components/landing/risk-matrix";
import { SiteFx } from "@/components/landing/site-fx";
import { TeamGrid } from "@/components/landing/team-grid";
import { Town } from "@/components/landing/town";
import { Close, Hero } from "@/components/landing/vault";
import s from "@/components/landing/site.module.css";
import { FOUNDATION_PRICE, PARTNER_PRICE } from "@/lib/billing";
import { WAITLIST_MODE } from "@/lib/flags";
import { INCEPTION_BADGE, PARENT_COMPANY } from "@/lib/inception";
import { CONTACT } from "@/lib/legal";

// The landing page, from the owner's own design (28 Dec 2026). Every line about the programme is a claim about the
// product as it ships: 25 tasks over 12 weeks, checked automatically against an answer key held on the server, and no
// person grading work. Keep it that way.
const i = (n: number) => ({ "--i": n }) as React.CSSProperties;
const PROPOSAL_HREF = "/waitlist?audience=university";
const DEPARTMENT = "https://grcdepartment.com";

const WORRIES: [string, string][] = [
  ["\u201cFreshers need 1\u20133 years' experience?\u201d", "Job posts want practical work you can't get without a job."],
  ["\u201cWhat do I put in an interview?\u201d", "A degree, but no real work to point to."],
  ["\u201cWhich of these keywords actually matter?\u201d", "ISO 27001, SOC 2, risk register, audit evidence, control testing, vendor risk, SoA, Annex A."],
];

const STAGES: { name: string; weeks: string; bg: string; ink?: string }[] = [
  { name: "Foundation", weeks: "Weeks 1 and 2. Foundation exam in week 2.", bg: "#2C2766" },
  { name: "Policy, roles, risk, the SoA and support", weeks: "Weeks 3 to 6. Mentor call after week 4.", bg: "#5449B4" },
  { name: "Controls, audit and certification readiness", weeks: "Weeks 7 to 12. Mentor calls after weeks 8 and 12, final exam in week 12.", bg: "#A79BFF", ink: "#070B1A" },
];
/** The three blocks of GRC 101, as on its own page: the folders in its card. */
const BLOCKS: [string, string, number][] = [["Weeks 1–2", "Foundation and the baseline gap", 5], ["Weeks 3–6", "Policy, roles, risk, the SoA and support", 8], ["Weeks 7–12", "Controls, audit and certification readiness", 12]];
const COUNTS: [string, string][] = [["25", "tasks"], ["216", "checked steps"], ["113", "judgement calls"], ["93", "Annex A controls"]];
const POINTS: [string, string][] = [
  ["Real-world task experience", "Join a Group GRC Office and work for a simulated BPO that runs call centres from Manila: real files, inboxes, registers and policies, not slides."],
  ["A 12-week working rhythm", "Pick your start date and your plan sets a due date for every task, week by week, like a real engagement."],
  ["Decisions with no clean answer", "Make 113 practitioner calls on access, privacy, risk and evidence, and see which option a professional would back, and why."],
  ["Feedback on every step", "Each check tells you what you got right and what you missed, against an answer key held on the server. No person grades your work."],
  ["Real, measurable impact", "Completed work compiles into a CV, credential badges and a verifiable certificate that proves capability."],
  ["Labs and exams", "Five mandatory Tech Labs, a Foundation Gate Exam in week 2 and a Final Exam in week 12."],
];
const LATER: [code: string, who: string, body: string][] = [
  ["GRC 301", "Advanced. GRC Specialist, 2\u20134 years", "Leads risk assessments and assurance engagements across frameworks, manages third-party risk, and drives remediation to closure. Builds directly on the work you complete in GRC 101."],
  ["GRC 501", "Leadership. GRC Leader, 5+ years", "Sets GRC strategy, designs the operating model, and reports risk posture to the board and executive leadership. The capstone leadership track of the programme."],
];
const CLIMB = ["Complete GRC 101 on grcmentor", "Interview with GRC Department", "Join the internship on live client work", "Be considered for further engagement"];

const FAQS: FaqEntry[] = [
  { q: "Who is the GRC mentorship programme for?", a: "Anyone starting or growing a career in governance, risk and compliance: students, career-changers and early-career analysts who want hands-on, job-ready experience." },
  { q: "Do I need prior experience?", a: "No. GRC 101 starts from the foundations and assumes no background. The advanced tracks build on the work you complete." },
  { q: "How does the programme actually work?", a: "You join the Group GRC Office of a simulated BPO in Manila and work on one engagement, ISO/IEC 27001 certification readiness, over 12 weeks and 25 tasks, with worked examples from a second organisation, an EdTech company. Each task is a short set of steps: check a file, make a decision, fill in a register, answer an inbox message. Every step gives you feedback, checked automatically against answer keys held on the server. No person reviews your work." },
  { q: "Will I talk to a real person?", a: "Yes. GRC 101 includes three one-to-one sessions with a human mentor: 30 minutes each on Microsoft Teams, after weeks 4, 8 and 12. You book a time that suits you from your Dashboard and bring your doubts and questions. The mentor does not grade your work; that stays automated." },
  { q: "Which standards and frameworks will I learn?", a: "GRC 101 is built on ISO/IEC 27001:2022 alone, worked through every task. Others, such as SOC 2, GDPR, NIS2, PCI DSS and HIPAA, come in GRC 301 and GRC 501." },
  { q: "Will this help me get hired?", a: "Yes. Your completed work compiles into a CV, credential badges and a verifiable certificate. The Career page shows how much of each typical entry-level GRC role your work already covers, with a live search for openings." },
  { q: "How long does each track take?", a: "GRC 101 runs on a 12-week plan that starts on the date you choose." },
  { q: "Universities: do our faculty need to teach or grade?", a: "No. Work is checked automatically, so you supply no markers or mentors. Your university approves the partnership, tells eligible students and supports outreach." },
  { q: "Is this an ISO/IEC 27001 certification?", a: "No. It is a grcmentor training credential, not issued or endorsed by ISO, IEC or any accreditation or certification body." },
];

function Facts() {
  return (
    <section className={s.slab}>
      <div className={`${s.wrap} ${s.facts}`}>
        <div className={s.rise}>
          <h2 className={s.h3}>Prepares you for ISO/IEC 27001 Lead Implementer</h2>
          <p className={s.body}>ISMS scope, risk assessment and treatment, the Statement of Applicability, internal audit and certification readiness are worked inside your tasks. It is practice for the role and its exam. An accredited exam body awards the certificate itself.</p>
        </div>
        <div className={s.rise} style={i(1)}>
          <h2 className={s.h3}>Aligned with industry standards</h2>
          <p className={s.body}>GRC 101 is built on ISO/IEC 27001:2022. SOC 2, GDPR, NIS2, PCI DSS and HIPAA come in GRC 301 and GRC 501.</p>
        </div>
        <div className={s.rise} style={i(2)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={INCEPTION_BADGE} alt="NVIDIA Inception Program" width={180} height={67} className="mb-3.5 block h-auto w-[176px] rounded-xl bg-white p-2" />
          <h2 className={s.h3}>NVIDIA Inception program member</h2>
          <p className={s.body}>grcmentor is a product of {PARENT_COMPANY}, a member of the NVIDIA Inception program, which supports the AI-assisted grading and feedback we are bringing to learners.</p>
        </div>
      </div>
    </section>
  );
}

function Worries() {
  return (
    <section className={s.wrap}>
      <h2 data-decode className={`${s.h2} max-w-[760px]`}>{"Graduation is close. The next step isn't clear."}</h2>
      <p className={s.lead} style={{ maxWidth: 640 }}>{"Companies ask for experience you haven't had a chance to get. LinkedIn throws a hundred keywords at you. grcmentor gives you the practice, and the proof."}</p>
      <div className={s.worries}>
        {WORRIES.map(([q, a], n) => (
          <div key={q} data-glow className={`${s.panel} ${s.worry} ${s.rise}`} style={i(n)}><b>{q}</b><p className={s.body} style={{ marginTop: 14 }}>{a}</p></div>
        ))}
      </div>
    </section>
  );
}

function Demo() {
  return (
    <section id="demo" className={`${s.slab} ${s.violet}`}>
      <div className={s.wrap}>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-3">
          <div>
            <h2 data-decode className={s.h2}>Watch it from first task to CV</h2>
            <p className={s.lead}>See the real grcmentor screens in 1 minute 7 seconds. Do GRC work for simulated organisations, get every task scored, and turn it into a CV, matched job roles and credentials you can show employers.</p>
          </div>
          <Link href="/features" className={s.link}>See every feature in detail</Link>
        </div>
        <div className={`${s.lid} mt-10`}><DemoVideo /></div>
      </div>
    </section>
  );
}

function Program() {
  return (
    <section id="program" className={s.sec} style={{ marginTop: "clamp(6px, 1.2vw, 20px)" }}>
      <div className={s.hall}>
        <Hall />
        <div className={`${s.wrap} ${s.hallText}`} style={{ position: "absolute" }}>
          <h2 data-decode className={s.h2big}>Twelve weeks inside one audit</h2>
          <p className={s.lead} style={{ maxWidth: 660, marginTop: 12, color: "#D5DEF8" }}>A programme built around doing the work, not watching lectures. You take one ISO/IEC 27001 engagement from scope to certification readiness.</p>
        </div>
      </div>
      <div className={s.wrap} style={{ paddingTop: 24 }}>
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
        <dl className={s.counts}>
          {COUNTS.map(([n, what]) => <div key={what} className="flex flex-col-reverse justify-end"><dt className="mt-1.5 text-[18px]">{what}</dt><dd data-count className={s.num}>{n}</dd></div>)}
        </dl>
        <div className={s.points}>
          {POINTS.map(([h, p], n) => <div key={h} className={s.rise} style={i(n % 3)}><h3 className={s.h3}>{h}</h3><p className={s.body}>{p}</p></div>)}
        </div>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section id="tracks" className={s.slab}>
      <div className={s.wrap}>
        <h2 data-decode className={s.h2}>Choose your track</h2>
        <p className={s.lead}>A progression from practitioner to leader. Start where you are and build a portfolio of checked work.</p>
        <div className={s.tracks}>
          <div data-glow className={`${s.panel} ${s.first} ${s.rise}`}>
            <div className="text-[#1D1746]">Foundations. GRC Analyst, 0–2 years</div>
            <h3 className="font-display mt-1 text-[58px] font-semibold leading-[1.05]">GRC 101</h3>
            <p className="mt-3.5 max-w-[580px] text-[18px]">Works an ISO/IEC 27001 management system end to end: scope, gap analysis, risk, controls, internal audit and certification readiness.</p>
            <p className="mt-2.5 max-w-[580px] text-[#1D1746]">{"Prepares you for ISO/IEC 27001 Lead Implementer. Includes 3 one-to-one sessions with a human mentor and 14 weeks' access. No experience needed."}</p>
            <div className="mt-[22px] flex flex-wrap items-baseline gap-x-3.5 gap-y-1"><span className="font-display text-[44px] font-semibold leading-[1.1]">{FOUNDATION_PRICE}</span><span className="text-[18px] text-[#1D1746]">USD, one-time payment, full track access</span></div>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
              <AccountLink href={CTA_HREF} className={`${s.btn} ${s.dark}`}>{WAITLIST_MODE ? "Enrol now" : "Start GRC 101"}</AccountLink>
              <Link href="/tracks/grc-101" className={s.link}>Know more</Link>
            </div>
            <ul className={s.files}>
              {BLOCKS.map(([weeks, title, tasks], n) => (
                <li key={weeks} style={i(n)}><div><span className="text-[#C9C1FF]">{weeks}</span><b>{title}</b><span className="text-[#C9D4F3]">{tasks} tasks</span></div></li>
              ))}
            </ul>
          </div>
          <div className={s.later}>
            {LATER.map(([code, who, body], n) => (
              <div key={code} data-glow className={`${s.panel} ${s.rise}`} style={i(n + 1)}>
                <div className="text-[#B4C0E4]">{who}</div>
                <h3 className="font-display mt-1 text-[34px] font-semibold leading-[1.1]">{code}</h3>
                <p className="mt-2 text-[#C2CDEE]">{body}</p>
                <p className="mt-3 font-semibold text-[#FFC46B]">Coming soon</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Universities() {
  return (
    <section id="universities" className={s.sec}>
      <div className={s.wrap}>
        <div className={s.two} style={{ alignItems: "end" }}>
          <div>
            <h2 data-decode className={s.h2big}>Bring GRC 101 to your campus</h2>
            <p className={s.lead} style={{ maxWidth: 560 }}>Your university facilitates, we deliver. Your students get 12 weeks of checked, real-world GRC work, planned around your academic calendar and alongside your curriculum, with a defined route to internships at GRC Department.</p>
            <div className="mt-7 flex flex-wrap gap-3.5">
              <Link href={PROPOSAL_HREF} className={s.btn}>Request a proposal</Link>
              <Link href="/universities" className={`${s.btn} ${s.quiet}`}>See the university partnership</Link>
            </div>
          </div>
          <div>
            <div data-glow className={`${s.panel} ${s.cost} ${s.rise}`}><span>Cost to the university</span><span className={s.num}>$0</span></div>
            <div data-glow className={`${s.panel} ${s.cost} ${s.rise}`} style={i(1)}><span>Each partner student, once</span><span className={s.num}>{PARTNER_PRICE}</span></div>
            <p className="mt-3.5 text-[16px] text-[#B4C0E4]">USD. Your university earns an incentive that grows with qualifying enrolments. Approval usually takes 1 to 2 weeks.</p>
          </div>
        </div>
        <div className="mt-12">
          <Cohort />
          <div className="mt-2.5 grid grid-cols-3 gap-3 font-semibold"><span>Your students</span><span className="text-center">One answer key</span><span className="text-right text-[#A79BFF]">Checked work</span></div>
        </div>
        <Phases />
        <p className={s.lead} style={{ marginTop: 30, maxWidth: 860, color: "#C2CDEE" }}>Your curriculum, exams, assessment and awards stay exactly as they are. Your faculty teach nothing, and every student is held to the same answer key, whether the cohort is 30 or 300.</p>
      </div>
    </section>
  );
}

function LiveWork() {
  return (
    <section className={s.slab}>
      <div className={`${s.wrap} ${s.two}`}>
        <div>
          <h2 data-decode className={s.h2}>From practice to live work</h2>
          <p className={s.lead}>GRC Department is where learning becomes practice: remote GRC delivery for live clients, with 320 catalogue services across 16 categories. Students from partner universities can interview for its paid, six-month internship.</p>
          <p className="mt-4 text-[16px] text-[#B4C0E4]">{"Each step depends on eligibility, interview, selection and open places. Taking part doesn't guarantee an internship or a job."}</p>
          <a href={DEPARTMENT} className={s.link}>Visit grcdepartment.com</a>
        </div>
        <ol className={s.climb}>
          {CLIMB.map((x, n) => <li key={x} data-glow className={`${s.panel} ${s.rise}`} style={i(n)}><span className={s.num}>{n + 1}</span><span>{x}</span></li>)}
        </ol>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <SiteFx />
      <Link href="/universities" className="relative z-10 block bg-[#A79BFF] px-5 py-[9px] text-center text-[15px] text-[#070B1A] no-underline transition-colors duration-150 hover:bg-[#BDB4FF]">
        <span className="font-semibold">Universities:</span> bring GRC 101 to your campus, at no cost to the university. <span className="underline underline-offset-4">See the partnership</span>
      </Link>
      <Nav active="/" over />
      <main>
        <Hero ctaHref={CTA_HREF} />
        <Facts />
        <Worries />
        <Demo />
        <Benefits><AccountLink href={CTA_HREF} className={`${s.btn} ${s.dark}`}>{WAITLIST_MODE ? "Enrol now" : "Start with GRC 101"}</AccountLink></Benefits>
        <section className={s.slab}><div className={s.wrap}><FirstTask /></div></section>
        <Program />
        <section className={s.slab}><div className={s.wrap}><RiskMatrix /></div></section>
        <MentorBand />
        <section id="industries" className={s.slab}>
          <div className={s.wrap}>
            <h2 data-decode className={s.h2}>Industries that hire GRC talent</h2>
            <p className={s.lead} style={{ maxWidth: 760 }}>GRC 101 puts you inside a customer-operations BPO, with worked examples from an EdTech platform holding student data. The rest are where the same skills take you.</p>
            <Town />
          </div>
        </section>
        <Tracks />
        <Universities />
        <LiveWork />
        <section id="team" className={s.sec}>
          <div className={s.wrap}>
            <h2 data-decode className={s.h2}>The people behind grcmentor</h2>
            <p className={s.lead}>The team helping people become job-ready GRC professionals through real work.</p>
            <TeamGrid />
          </div>
        </section>
        <section id="faq" className={s.slab}>
          <div className={s.wrap}>
            <h2 data-decode className={s.h2}>Frequently asked questions</h2>
            <p className={s.lead}>Everything you need to know before you start. Still unsure? Write to <a href={`mailto:${CONTACT.support}`} className={s.link} style={{ padding: 0 }}>{CONTACT.support}</a></p>
            <Faq items={FAQS} />
          </div>
        </section>
        <Close>
          <h2 data-decode className={`${s.h2} max-w-[520px]`} style={{ fontSize: "clamp(38px, 5vw, 72px)", lineHeight: 1.02 }}>Ready to build a GRC career?</h2>
          <p className="mt-[18px] max-w-[420px] text-[20px]">
            {WAITLIST_MODE ? "We're onboarding in batches. Enrol now and we'll let you know the moment your place opens." : "Start GRC 101 today. Your first task takes minutes to begin."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3.5">
            <AccountLink href={CTA_HREF} className={s.btn}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</AccountLink>
            <Link href="/universities" className={`${s.btn} ${s.light}`}>University partnership</Link>
          </div>
        </Close>
      </main>
      <SiteFooter />
    </div>
  );
}
