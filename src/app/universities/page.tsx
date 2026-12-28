import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Nav, SiteFooter } from "@/components/landing/chrome";
import { Cohort } from "@/components/landing/cohort";
import { SiteFx } from "@/components/landing/site-fx";
import { Town } from "@/components/landing/town";
import s from "@/components/landing/site.module.css";
import { PARTNER_PRICE } from "@/lib/billing";
import { PARENT_COMPANY } from "@/lib/inception";
import { CERT_DISCLAIMER, CONTACT } from "@/lib/legal";
import u from "./uni.module.css";

export const metadata: Metadata = {
  title: "Universities | GRC Mentor",
  description:
    "Partner with GRC Mentor to give your students 12 weeks of checked, real-world GRC work on ISO/IEC 27001, with a route to internships at GRC Department.",
};

// The university partnership page (manager's handoff, 2 Dec 2026). Reached from the landing page's ribbon and band and
// from the footer; it is deliberately not a header tab.
//
// Every line about the programme is a claim about the product as it ships, the same rule as the landing page: one
// standard (ISO/IEC 27001:2022), 12 weeks, 25 tasks, 216 steps, checked automatically against an answer key, and no
// person reviewing student work. The handoff's "practitioner review", "Assessment Board" and five-framework copy
// describe things GRC 101 does not do, so they are not here. The student fee is public; the incentive rates and the
// internship stipend amounts are not (owner, 3 Dec 2026) and go in the partnership proposal only.
// The named graduates have agreed in writing to appear (owner, 3 Dec 2026).

const PROPOSAL_HREF = "/waitlist?audience=university";
const PARTNER_MAIL = `mailto:${CONTACT.partners}?subject=University%20partnership%20enquiry`;

type Card = { title: string; body: string };

const WHY: Card[] = [
  { title: "Structured learning", body: "A defined 12-week programme with a due date for every task, feedback at every step and an AI mentor students can ask as they work." },
  { title: "Complement the curriculum", body: "Students build practical, industry-relevant GRC knowledge alongside your academic programmes." },
  { title: "Professional exposure", body: "Students use the processes, registers, documentation and working methods real GRC functions use." },
  { title: "Internship pathway", body: "A structured route through which eligible students can be assessed for internships at GRC Department." },
  { title: "Career preparedness", body: "The partnership strengthens your industry engagement and prepares students for GRC careers." },
  { title: "Transparent framework", body: "The commercial and operational terms of your participation are set out clearly from the start." },
];

const PROGRAMME: Card[] = [
  { title: "Real-world task experience", body: "Students join a Group GRC Office and work tasks for a simulated call-centre operator in Manila: files, inboxes, registers and policies, not slides." },
  { title: "A 12-week working rhythm", body: "25 tasks, each with its own due date, week by week, like a real engagement. The cohort's start date is agreed with you." },
  { title: "Decisions with no clean answer", body: "113 judgement calls on access, privacy, risk and evidence, each followed by the option a professional would back, and why." },
  { title: "Feedback on every step", body: "Each check tells the student what they got right and what they missed, so they improve as they go." },
  { title: "Real, measurable impact", body: "Completed work builds into a CV, credential badges and a verifiable certificate." },
  { title: "One learner dashboard", body: "Students see their progress and their next step. The Working Desk sets out each week's tasks, and the Career view shows how their work maps to entry-level GRC roles." },
];

const STANDARD: { tag: string; body: string }[] = [
  { tag: "The management system", body: "Scope, gap analysis, risk assessment and treatment, internal audit and certification readiness, worked end to end." },
  { tag: "93 Annex A controls", body: "Every control is worked across 13 control sprints, ending in a Statement of Applicability." },
  { tag: "5 Tech Labs", body: "Mandatory hands-on labs where students examine technical evidence themselves." },
  { tag: "113 decisions", body: "Judgement calls where two options look right and the student has to commit to one." },
];

const UNI_ROLE: [string, string][] = [
  ["Institutional approval", "Route the proposal through the relevant university authorities for review and approval."],
  ["Student awareness", "Tell eligible students through the appropriate official channels."],
  ["Student mobilisation", "Support announcements, information sessions, circulation of approved material and student outreach."],
];

const OUR_ROLE: [string, string][] = [
  ["Programme delivery", "Deliver the agreed programme to enrolled students."],
  ["Learner support", "An AI mentor answers questions inside each step, and our team handles the problems students report."],
  ["Onboarding", "Give students registration, onboarding and access instructions."],
  ["Checking and credentials", "Run the automatic checking and issue credentials on completion."],
  ["Interview", "Interview students being considered for GRC Department."],
  ["Internship pathway", "Where opportunities exist, assess, interview and select students for internships."],
  ["Incentive administration", "Keep qualifying enrolment records and calculate your incentive."],
];

const PHASES: { title: string; body: string; out: string }[] = [
  { title: "University approval", body: "Your relevant authorities review and approve the partnership, and the commercial terms are confirmed.", out: "Approved partnership" },
  { title: "Cohort planning", body: "Single points of contact are confirmed, the 12-week schedule is aligned to your calendar and a communication plan is agreed.", out: "Approved cohort schedule" },
  { title: "Student outreach", body: "Eligible students are told through official channels, and information sessions are held.", out: "Student awareness" },
  { title: "Enrolment and onboarding", body: "Students enrol through your university's referral link with their university email address, and receive onboarding instructions and an access code.", out: "Enrolled students with access" },
  { title: "GRC 101 delivery", body: "12 weeks of ISO/IEC 27001 work: 25 tasks, 13 control sprints and 5 Tech Labs, with checking and feedback at every step.", out: "Programme completion" },
  { title: "Assessment and interview", body: "Students are evaluated at the relevant milestone, and those being considered for GRC Department are interviewed.", out: "Shortlisted students" },
  { title: "Cohort review", body: "We review participation and outcomes, validate qualifying enrolments and calculate your incentive.", out: "Incentive statement and next-cohort plan" },
];

const TIMING: [string, string][] = [
  ["University approval", "1 to 2 weeks, depending on your internal process"],
  ["Delivery", "Per the approved cohort schedule"],
  ["Assessment", "At the relevant programme milestone"],
  ["Internship selection", "Depends on available opportunities"],
  ["Programme review", "At agreed milestones or the end of the cohort"],
];

const INCENTIVE: [string, string][] = [
  ["Counted for you", "Every student who enrols through your referral link is recorded against your university."],
  ["Rises in steps", "The rate steps up as qualifying enrolments grow across the cohort."],
  ["Set out in writing", "The rates and thresholds are in your partnership proposal."],
];

const PATH: [string, string][] = [
  ["grcmentor", "Structured GRC skill development through GRC 101."],
  ["Interview", "Students interview to be considered for practical opportunities with GRC Department."],
  ["GRC Department internship", "Students who qualify through the interview can join the internship programme."],
  ["Professional engagement", "Successful interns may be considered for further engagement, depending on performance."],
];

const INTERNSHIP: { big: string; label: string; note: string }[] = [
  { big: "6 months", label: "Internship length", note: "With GRC Department, on live client work." },
  { big: "Paid", label: "Monthly stipend", note: "Paid by GRC Department. The amount is confirmed to each student at selection." },
  { big: "By offer", label: "After the internship", note: "Further engagement is possible where a role is offered. Not guaranteed." },
];

const FOR_UNI = [
  "Structured industry engagement in the GRC domain",
  "An extra industry-oriented learning opportunity for students",
  "A defined pathway from the programme to practical experience",
  "Student learning aligned to ISO/IEC 27001:2022",
  "An institutional incentive based on qualifying student participation",
];

const FOR_STUDENTS: [string, string][] = [
  ["A guided programme", "A defined 12-week plan with due dates and feedback, not self-directed study."],
  ["Organisational GRC", "How GRC responsibilities are structured and carried out in organisations."],
  ["Industry practice", "Hands-on use of the processes, registers and documentation GRC functions rely on."],
  ["Professional methods", "Working methods that help them move from university to the workplace."],
  ["Evidenced capability", "A CV, credential badges and a verifiable certificate on completion."],
  ["Career awareness", "An understanding of entry-level GRC roles and where they lead."],
  ["Internship consideration", "The chance to be considered, depending on assessment, selection and availability."],
  ["Further engagement", "Possible consideration later, depending on performance and opportunities."],
];

const JOURNEY: [string, string][] = [
  ["Fresh graduate", "Strong cybersecurity theory, but no corporate GRC experience."],
  ["GRC 101 on grcmentor", "Simulated engagements and checked work, step by step."],
  ["GRC 101 earned", "A CV, credential badges and a verifiable certificate."],
  ["Working with GRC Department", "Interview cleared, and now applying GRC on live work."],
];

const FEATURED = { initials: "PA", name: "Priyanshi Arora", university: "The NorthCap University" };
const GRADUATES: { initials: string; name: string; university: string }[] = [
  { initials: "KM", name: "Khushi Manchanda", university: "The NorthCap University" },
  { initials: "AN", name: "Abdu Nafih", university: "APJ Abdul Kalam Technological University" },
  { initials: "SP", name: "Sarah Sameer Parkar", university: "Arab Open University" },
];

const SERVICES: [string, string, string][] = [
  ["ASM", "Access Rights Baseline Analysis", "Assessment and Analysis"],
  ["BCR", "Alternate Site and Workspace Recovery Planning", "Business Continuity and Resilience Planning"],
  ["COM", "Board-Level Compliance Summary Preparation", "Communication and Advisory"],
  ["CMP", "Breach Notification Readiness Assessment", "Compliance and Regulatory Management"],
];

const TRACKS: { tag: string; code: string; role: string; body: string; foot: string; live?: boolean }[] = [
  { tag: "Foundations", code: "GRC 101", role: "GRC Analyst · 0 to 2 years", body: "Works an ISO/IEC 27001 management system end to end: scope, gap analysis, risk, controls, internal audit and certification readiness.", foot: `Available now · ${PARTNER_PRICE} per student`, live: true },
  { tag: "Advanced", code: "GRC 301", role: "GRC Specialist · 2 to 4 years", body: "Leads risk assessments and assurance engagements across frameworks, manages third-party risk and drives remediation to closure.", foot: "Planned for future release" },
  { tag: "Leadership", code: "GRC 501", role: "GRC Leader · 5+ years", body: "Sets GRC strategy, designs the operating model and reports risk posture to executive leadership.", foot: "Planned for future release" },
];

const TERMS: [string, string][] = [
  ["Nature of collaboration", "A structured educational and industry-engagement partnership that provides meaningful learning and exposure to GRC practice."],
  ["Academic alignment", "Complements your academic environment and runs alongside your curriculum and established requirements."],
  ["Student opportunities", "After GRC 101, students interview with GRC Department. Those who clear the interview can go on to practical opportunities."],
  ["Student participation", "Students take an active part in the programme's requirements, and follow both parties' guidelines."],
  ["Confidentiality", "Non-public information is kept confidential and used responsibly, only for the purposes of the collaboration."],
  ["Intellectual property", "Each party keeps its existing IP. grcmentor materials remain subject to their owner's rights."],
  ["Data protection", "Student and institutional information is handled responsibly and shared only as reasonably needed, in line with applicable law."],
  ["Branding and communication", "Either party may use the other's name, logo and branding in approved communications, after coordinating and getting approval first."],
  ["Changes and enhancements", "Improvements can be discussed and added. Material changes are confirmed by both parties in writing."],
  ["Term", "Starts on the effective date, lasts for the period set out in the agreement and can be extended by mutual agreement."],
  ["Continuity and closure", "Ongoing student activities continue, any ending is orderly and both parties settle any outstanding matters together."],
  ["Collaboration and resolution", "Concerns go first to nominated representatives, then to authorised management where needed."],
  ["Governing law", "Governed by the law of the jurisdiction set out in the partnership agreement, unless the parties agree otherwise in writing."],
];

const NEXT: Card[] = [
  { title: "University review and approval", body: "We send you a tailored partnership proposal to route through your relevant authorities." },
  { title: "Cohort planning", body: "We confirm points of contact and agree the 12-week cohort schedule around your academic calendar." },
  { title: "Student outreach and enrolment", body: "Launch through your official channels, and students enrol with your university's referral link." },
];

const i = (n: number) => ({ "--i": n }) as CSSProperties;

function Head({ title, children, big }: { title: string; children?: ReactNode; big?: boolean }) {
  return (
    <>
      <h2 data-decode className={big ? s.h2big : s.h2} style={{ maxWidth: 980 }}>{title}</h2>
      {children && <p className={s.lead} style={{ maxWidth: 820 }}>{children}</p>}
    </>
  );
}

/** Title and a sentence, each under a line that draws itself as you reach it. */
function Points({ items }: { items: Card[] }) {
  return (
    <div className={`${s.points} ${u.lined}`}>
      {items.map((c, n) => (
        <div key={c.title} className={s.rise} style={i(n % 3)}>
          <h3 className={s.h3}>{c.title}</h3>
          <p className={s.body}>{c.body}</p>
        </div>
      ))}
    </div>
  );
}

function Hero() {
  return (
    <section className={u.hero}>
      <div className={`${s.wrap} ${u.heroText}`}>
        <h1 className={`${s.h1} ${s.in}`}>Build job-ready GRC talent on your campus, through real work.</h1>
        <p className={`${s.lead} ${s.in}`} style={{ ...i(1), maxWidth: 780, color: "#C9D4F3" }}>
          grcmentor gives your students a structured 12-week Governance, Risk and Compliance programme. They work a simulated
          enterprise engagement on ISO/IEC 27001, every step is checked and gets feedback at once, and there is a defined route
          into live GRC work at GRC Department. Your university facilitates. We deliver.
        </p>
        <div className={`mt-8 flex flex-wrap justify-center gap-3.5 ${s.in}`} style={i(2)}>
          <Link href={PROPOSAL_HREF} className={s.btn}>Request a partnership proposal</Link>
          <a href="#how" className={`${s.btn} ${s.quiet}`}>See how the partnership works</a>
        </div>
      </div>
      <div className={`${u.stream} ${s.in}`} style={i(4)}>
        <Cohort />
        <div className="mt-2.5 grid grid-cols-3 gap-3 font-semibold"><span>Your students</span><span className="text-center">One answer key</span><span className="text-right text-[#A79BFF]">Checked work</span></div>
      </div>
    </section>
  );
}

const STATS: [string, string][] = [
  ["12", "Week cohort"], ["25", "Tasks"], ["93", "Annex A controls"],
  [PARTNER_PRICE, "Per student, one-time"], ["216", "Checked steps"], ["113", "Judgement calls"],
];
const DOES: [string, string[]][] = [
  ["Your university", ["Approves the partnership", "Tells eligible students", "Supports outreach"]],
  ["grcmentor", ["Delivers the programme", "Checks every step", "Runs the internship pathway"]],
];

function Glance() {
  return (
    <section aria-label="Partnership at a glance" className={s.slab}>
      <div className={s.wrap}>
        <div className={s.two}>
          <div>
            <h2 data-decode className={s.h2}>Partnership at a glance</h2>
            <div className={u.stats}>
              {STATS.map(([big, label], n) => (
                <div key={label} className={s.rise} style={i(n % 3)}>
                  <div data-count className={s.num}>{big}</div>
                  <div className="mt-2 text-[#C2CDEE]">{label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {DOES.map(([who, does], k) => (
                <div key={who} data-glow className={`${s.panel} ${s.rise} p-7`} style={i(k)}>
                  <h3 className={s.h3}>{who}</h3>
                  <ul className={u.dots}>{does.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
              ))}
            </div>
            <div data-glow className={`${s.panel} ${s.rise} p-7`}>
              <h3 className={s.h3}>Complements your curriculum. It doesn&apos;t replace it.</h3>
              <p className={s.body} style={{ color: "#C2CDEE" }}>Your curriculum, examinations, assessment and award requirements stay exactly as they are. Your faculty don&apos;t teach or mentor anything.</p>
            </div>
            <p className="font-semibold text-[#C9C1FF]">Approval usually takes 1 to 2 weeks, depending on your internal process.</p>
          </div>
        </div>
        <ul className={u.chips}>
          {["ISO/IEC 27001:2022", "All 93 Annex A controls", "5 Tech Labs", "Verifiable certificate", "NVIDIA Inception Program member"].map((c, n) => <li key={c} className={s.rise} style={i(n)}>{c}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Standard() {
  return (
    <section className={s.sec}>
      <div className={s.wrap}>
        <Head title="Built on the standard employers certify against">GRC 101 works one standard properly: ISO/IEC 27001:2022, from scope to certification readiness. More standards and frameworks come in GRC 301 and GRC 501.</Head>
        <div className="mt-11 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STANDARD.map((x, n) => (
            <div key={x.tag} data-glow data-tilt className={`${s.panel} ${s.rise} ${u.tilt} p-7`} style={i(n)}>
              <h3 className={s.h3}>{x.tag}</h3>
              <p className={s.body} style={{ color: "#C2CDEE" }}>{x.body}</p>
            </div>
          ))}
        </div>
        <h3 className={s.h2} style={{ marginTop: "clamp(60px, 7vw, 104px)", fontSize: "clamp(26px, 2.6vw, 36px)" }}>One engagement, skills that carry to every sector</h3>
        <p className={s.lead}>Students work inside a business process outsourcer, with worked examples from an education technology platform holding student data.</p>
        <Town notes={["In GRC 101", "In GRC 101"]} />
      </div>
    </section>
  );
}

function Assessment() {
  const stages = [
    { k: "As they work", title: "Automatic step checks", body: "Each of the 216 steps is checked against an answer key held on our server as the student completes it. They see at once what they got right and what they missed." },
    { k: "At the hard moments", title: "Judgement calls", body: "113 decisions with no clean answer. The student commits to a choice, then sees which option a professional would back, and why." },
  ];
  return (
    <section className={`${s.slab} ${s.violet}`}>
      <div className={s.wrap}>
        <Head title="Checked at every step, to one standard">Work is checked throughout the engagement, not only at the end, and every student in the cohort is held to the same answer key.</Head>
        <div className="mt-11 grid gap-5 md:grid-cols-2">
          {stages.map((x, n) => (
            <div key={x.title} data-glow className={`${s.panel} ${s.rise} p-8 md:p-10`} style={i(n)}>
              {/* 216 steps ticking off, and one choice of four being made: what the words beside them say. */}
              {n === 0 ? <div aria-hidden className={u.steps}>{Array.from({ length: 24 }, (_, k) => <i key={k} style={{ "--k": k } as CSSProperties} />)}</div> : <div aria-hidden className={u.options}><i /><i /><i /><i /></div>}
              <p className="font-semibold text-[#C9C1FF]">{x.k}</p>
              <h3 className={s.h3} style={{ marginTop: 6, fontSize: 26 }}>{x.title}</h3>
              <p className={s.body} style={{ color: "#C2CDEE" }}>{x.body}</p>
            </div>
          ))}
        </div>
        <div className={`${s.points} ${u.lined}`}>
          <div className={s.rise}><h3 className={s.h3}>No person grades student work</h3><p className={s.body}>A cohort of 30 and a cohort of 300 are checked the same way, and no student waits on a reviewer. You are not asked to supply markers or mentors.</p></div>
          <div className={s.rise} style={i(1)}><h3 className={s.h3}>A certificate that can be verified</h3><p className={s.body}>Issued only at 100% completion, with a public verification link and a three-year validity.</p></div>
        </div>
        <p className="mt-10 max-w-[900px] text-[16px] text-[#B4C0E4]">{CERT_DISCLAIMER}</p>
      </div>
    </section>
  );
}

function Numbered({ items, two }: { items: [string, string][]; two?: boolean }) {
  return (
    <ol className={`${u.numbered} ${two ? "sm:grid-cols-2" : ""}`}>
      {items.map(([t, d], n) => (
        <li key={t}><span className={`${u.disc} font-display`}>{n + 1}</span><div><h4 className={s.h3} style={{ fontSize: 19 }}>{t}</h4><p className={s.body} style={{ marginTop: 4 }}>{d}</p></div></li>
      ))}
    </ol>
  );
}

function Roles() {
  return (
    <section id="how" className={s.sec}>
      <div className={s.wrap}>
        <Head big title="Your university facilitates. We deliver.">Your university&apos;s role is institutional facilitation. You won&apos;t need to deliver the grcmentor programme or provide technical mentorship unless we agree that separately.</Head>
        <div className="mt-11 grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <div data-glow className={`${s.panel} ${u.fromLeft} flex flex-col p-7 md:p-10`}>
            <p className="font-semibold text-[#C9C1FF]">Your university</p>
            <h3 className={s.h3} style={{ fontSize: 26, marginTop: 4 }}>An institutional facilitation role</h3>
            <Numbered items={UNI_ROLE} />
            <p className={u.note} style={{ marginTop: "auto" }}>Your role complements your existing academic activities. It doesn&apos;t replace or change your curriculum, examinations, assessment or award requirements.</p>
          </div>
          <div data-glow className={`${s.panel} ${u.fromRight} p-7 md:p-10`} style={{ background: "#2C2766" }}>
            <p className="font-semibold text-[#C9C1FF]">grcmentor</p>
            <h3 className={s.h3} style={{ fontSize: 26, marginTop: 4 }}>We run the programme end to end</h3>
            <div className={u.onViolet}><Numbered items={OUR_ROLE} two /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Implementation() {
  return (
    <section className={s.slab}>
      <div className={s.wrap}>
        <Head title="From approval to cohort review in seven phases">GRC 101 runs as a 12-week cohort. We agree the cohort schedule with you before it starts, and plan it around your academic calendar.</Head>
        <ol className={u.phases}>
          {PHASES.map((p, n) => (
            <li key={p.title} className={n === 4 ? u.main : undefined}>
              <span className={`${u.stop} font-display`}>{n + 1}</span>
              <div data-glow className={`${s.panel} ${u.phase}`}>
                <div>
                  <h3 className={s.h3}>{p.title}</h3>
                  {n === 4 && <><p className="mt-1 font-semibold text-[#C9C1FF]">12 weeks</p><div aria-hidden className={u.twelve}>{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ "--k": k } as CSSProperties} />)}</div></>}
                </div>
                <p className="text-[#C2CDEE]">{p.body}</p>
                <p><span className="block text-[#B4C0E4]">Result</span><b className="font-semibold">{p.out}</b></p>
              </div>
            </li>
          ))}
        </ol>
        <div data-glow className={`${s.panel} ${s.rise} mt-10 p-7 md:p-10`}>
          <h3 className={s.h3}>How long each part takes</h3>
          <dl className={u.timing}>
            {TIMING.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </div>
    </section>
  );
}

function Costs() {
  return (
    <section id="costs" className={s.sec}>
      <div className={s.wrap}>
        <Head title="One student fee. An incentive for your university.">Students pay a one-time fee for full track access. Your university earns an incentive linked to the number of qualifying enrolments that come through the partnership.</Head>
        <div className={`${s.two} mt-12`} style={{ alignItems: "center" }}>
          <div className={s.deck}>
            <div data-glow data-tilt className={`${s.panel} ${s.price}`}>
              <h3 className={s.h3}>Partner programme fee</h3>
              <div className={s.num} style={{ color: "#070B1A", fontSize: "clamp(76px, 9vw, 128px)", marginTop: 14 }}>{PARTNER_PRICE}</div>
              <p className="mt-2 text-[19px] font-semibold">USD per student, one-time</p>
              <p className="mt-3 text-[#1D1746]">This covers each student&apos;s place on the structured GRC 101 programme.</p>
              <ul>
                {["Full access to the GRC 101 track", "No subscription or recurring charge", "Paid at enrolment, by students signing up with their university email", "No cost to the university"].map((c) => <li key={c}>{c}</li>)}
              </ul>
              <p className="mt-4 text-[16px] text-[#1D1746]">The payer, invoicing, taxes, payment schedule and refund or cancellation terms are confirmed in the partnership agreement.</p>
            </div>
          </div>
          <div>
            <p className="font-semibold text-[#C9C1FF]">University partnership incentive</p>
            <h3 className={s.h2} style={{ marginTop: 6, fontSize: "clamp(26px, 2.6vw, 36px)" }}>The incentive grows with qualifying enrolments</h3>
            <p className={s.lead}>An institutional incentive linked to the number of qualifying student enrolments that come through your university&apos;s partnership.</p>
            {/* Three steps, each higher than the last: the shape says it rises, and no rate is named. */}
            <ol className={u.rises}>
              {INCENTIVE.map(([t, d], n) => (
                <li key={t} className={s.rise} style={i(n)}><span className={`${s.num} ${u.big}`}>{n + 1}</span><div><h4 className={s.h3}>{t}</h4><p className={s.body} style={{ marginTop: 4 }}>{d}</p></div></li>
              ))}
            </ol>
            <p className={u.note}>We keep the qualifying enrolment records and calculate your incentive during the cohort review, then issue an incentive statement for the cohort.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Steps along one line; a light runs down it and the last stop stays lit. */
function Line({ items }: { items: [string, string][] }) {
  return (
    <ol className={u.line} style={{ "--n": items.length } as CSSProperties}>
      {items.map(([t, d], n) => (
        <li key={t} className={s.rise} style={{ ...i(n), "--k": n } as CSSProperties}>
          <span className={`${u.stop} font-display`} data-end={n === items.length - 1 || undefined}>{n + 1}</span>
          <h3 className={s.h3}>{t}</h3>
          <p className={s.body}>{d}</p>
        </li>
      ))}
    </ol>
  );
}

function Pathway() {
  return (
    <section id="pathway" className={`${s.slab} ${s.violet}`}>
      <div className={s.wrap}>
        <Head title="Where learning becomes practice">GRC Department is the practical, industry-oriented arm of the pathway. After GRC 101, selected students work on live GRC engagements there, which reinforces what they learned in the programme.</Head>
        <Line items={PATH} />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {INTERNSHIP.map((x, n) => (
            <div key={x.label} data-glow className={`${s.panel} ${s.rise} p-7 md:p-9`} style={i(n)}>
              <div className={s.num} style={{ fontSize: "clamp(38px, 3.8vw, 54px)" }}>{x.big}</div>
              <h3 className={s.h3} style={{ marginTop: 12 }}>{x.label}</h3>
              <p className={s.body} style={{ color: "#C2CDEE" }}>{x.note}</p>
            </div>
          ))}
        </div>
        <div className={u.caution}>
          <Icon name="alertTriangle" size={22} />
          <div>
            <h3 className={s.h3}>Consideration is not automatic</h3>
            <p className="mt-1.5">
              Every student who completes GRC 101 can be considered, but each step depends on eligibility, interview performance, selection and the
              opportunities available at the time. Taking part doesn&apos;t guarantee internship selection, employment or continued engagement.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section className={s.sec}>
      <div className={s.wrap}>
        <Head title="Value for your university and your students" />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>
            <h3 className={s.h2} style={{ fontSize: "clamp(26px, 2.6vw, 36px)" }}>For your university</h3>
            <ul className={s.ticked}>{FOR_UNI.map((b, n) => <li key={b} className={s.rise} style={i(n * 0.6)}><Icon name="check" size={28} strokeWidth={3} />{b}</li>)}</ul>
          </div>
          <div>
            <h3 className={s.h2} style={{ fontSize: "clamp(26px, 2.6vw, 36px)" }}>For your students</h3>
            <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {FOR_STUDENTS.map(([t, d], n) => <div key={t} className={s.rise} style={i(n % 2)}><h4 className={s.h3}>{t}</h4><p className={s.body} style={{ marginTop: 4 }}>{d}</p></div>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Graduates() {
  const story: [string, string][] = [
    ["Starting point", `Came from ${FEATURED.university} with academic grounding, but no hands-on experience of how GRC work is done inside organisations.`],
    ["In GRC 101", "Worked through simulated engagements on grcmentor, with checked deliverables at each stage."],
    ["Outcome", "Completed GRC 101, cleared the GRC Department interview and now does GRC work for live clients."],
  ];
  return (
    <section className={s.slab}>
      <div className={s.wrap}>
        <Head title="From fresh graduate to GRC professional">Fresh cybersecurity graduates from universities in several countries have completed GRC 101 and now work with GRC Department.</Head>
        <Line items={JOURNEY} />
        <div data-glow className={`${s.panel} ${s.rise} ${u.story}`}>
          <div>
            <p className="font-semibold text-[#C9C1FF]">Featured story</p>
            <span aria-hidden className={`${u.face} ${u.large} font-display`}>{FEATURED.initials}</span>
            <h3 className={s.h2} style={{ fontSize: "clamp(28px, 3vw, 40px)" }}>{FEATURED.name}</h3>
            <p className="mt-1.5 text-[#C2CDEE]">{FEATURED.university}</p>
            <p className="mt-6 text-[#C2CDEE]">Now working at<b className="block text-[22px] font-semibold text-white">grcdepartment</b>GRC 101 graduate</p>
          </div>
          <div>
            <ol className={u.told}>
              {story.map(([k, p]) => <li key={k}><h4 className={s.h3}>{k}</h4><p className="mt-1 text-[#C2CDEE]">{p}</p></li>)}
            </ol>
            <p className="mt-6 font-semibold text-[#C9C1FF]">From {FEATURED.university} to live GRC delivery: {FEATURED.name.split(" ")[0]} completed GRC 101 on grcmentor and now works with GRC Department.</p>
          </div>
        </div>
        <h3 className={s.h3} style={{ marginTop: 56, fontSize: 24 }}>More graduates now working with GRC Department</h3>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {GRADUATES.map((g, n) => (
            <div key={g.name} data-glow className={`${s.panel} ${s.rise} p-7`} style={i(n)}>
              <span aria-hidden className={`${u.face} font-display`}>{g.initials}</span>
              <h4 className={s.h3}>{g.name}</h4>
              <p className="text-[#C2CDEE]">{g.university}</p>
              <p className={s.body}>Completed GRC 101 on grcmentor, then cleared the GRC Department interview.</p>
              <p className="mt-4 font-semibold text-[#C9C1FF]">GRC 101. Now at GRC Department</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Department() {
  return (
    <section className={s.sec}>
      <div className={`${s.wrap} ${s.two}`} style={{ alignItems: "start" }}>
        <div>
          <Head title="Where our graduates work">Audit-ready GRC work delivered as discrete, scoped services. Graduates apply what they practised in GRC 101 to live client work.</Head>
          <h3 className={s.h3} style={{ marginTop: 26 }}>grcdepartment, remote GRC delivery</h3>
          <p className={s.body}>Governance, risk and compliance specialists in your time zone, wherever you operate.</p>
          <div className={u.stats} style={{ marginTop: 34 }}>
            {([["320", "Catalogue services"], ["16", "Delivery categories"], ["4 hrs", "Daily working overlap"]] as [string, string][]).map(([b, l], n) => (
              <div key={l} className={s.rise} style={i(n)}><div data-count className={s.num} style={{ fontSize: "clamp(38px, 3.8vw, 54px)" }}>{b}</div><div className="mt-2 text-[#C2CDEE]">{l}</div></div>
            ))}
          </div>
        </div>
        <div>
          <h3 className={s.h3}>Sample services, from 320 in the catalogue</h3>
          <ul className="mt-5 grid gap-3">
            {SERVICES.map(([code, name, cat], n) => (
              <li key={code} data-glow className={`${s.panel} ${u.service} ${u.slide}`} style={i(n)}><span className="font-display">{code}</span><div><b className="text-[19px] font-semibold">{name}</b><div className="text-[#B4C0E4]">{cat}</div></div></li>
            ))}
          </ul>
          <a href="https://grcdepartment.com" target="_blank" rel="noopener noreferrer" className={`${s.link} mt-5`}>All services on grcdepartment.com</a>
        </div>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section className={s.slab}>
      <div className={s.wrap}>
        <Head title="A progression from practitioner to leader">GRC 101 is the foundation track offered through university partnerships. Later tracks can be extended to your university by mutual agreement as they become available.</Head>
        {/* Each track stands on a higher step than the last. */}
        <div className={u.stairs}>
          {TRACKS.map((t, n) => (
            <div key={t.code} style={i(n)}>
              <div data-glow className={`${s.panel} ${u.track}`} data-live={t.live || undefined}>
                <p>{t.tag}</p>
                <h3 className={s.h2}>{t.code}</h3>
                <p className="mt-1.5 font-semibold">{t.role}</p>
                <p className="mt-4 flex-1">{t.body}</p>
                <p className={u.foot}>{t.foot}</p>
              </div>
              <span aria-hidden className={u.step} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Terms() {
  return (
    <section id="terms" className={s.sec}>
      <div className={s.wrap}>
        <Head title="Thirteen terms that frame the collaboration">A summary of the proposed agreement. The full terms, including the term period and governing law, are set out in your university&apos;s partnership agreement.</Head>
        <div className={u.terms}>
          {TERMS.map(([t, a], n) => (
            <details key={t} name="terms" data-glow className={s.panel}>
              <summary><span className="font-display">{n + 1}</span><b>{t}</b><Icon name="plus" size={18} strokeWidth={2.4} /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Partner() {
  return (
    <>
      <section id="partner" className={s.slab}>
        <div className={s.wrap}>
          <Head title="Let's build job-ready GRC talent together" />
          <Line items={NEXT.map((c) => [c.title, c.body])} />
        </div>
      </section>
      <section className={`${s.slab} ${s.lavender} ${u.end}`}>
        <span aria-hidden className={u.rings}><i /><i /><i /></span>
        <div className={s.wrap}>
          <h2 data-decode className={s.h2big}>Bring GRC 101 to your students</h2>
          <p className={s.lead} style={{ marginInline: "auto" }}>Tell us about your university and we&apos;ll send you a partnership proposal with the cohort plan, commercial terms and agreement summary.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Link href={PROPOSAL_HREF} className={`${s.btn} ${s.dark}`}>Request a partnership proposal</Link>
            <a href={PARTNER_MAIL} className={`${s.btn} ${s.light}`}>{CONTACT.partners}</a>
          </div>
        </div>
      </section>
    </>
  );
}

export default function UniversitiesPage() {
  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <SiteFx />
      <Nav active="/universities" cta={{ href: "#partner", label: "Partner with us" }} />
      <main>
        <Hero />
        <Glance />
        <section className={s.sec}>
          <div className={s.wrap}>
            <Head title="A structured bridge between academia and industry">Sound GRC practice depends as much on capable people as on frameworks and controls. This partnership helps your students build real capability, in practical ways that scale, rather than theory alone.</Head>
            <Points items={WHY} />
          </div>
        </section>
        <section className={s.slab}>
          <div className={s.wrap}>
            <Head title="Students learn GRC by doing the work">GRC 101 connects concepts to the processes, registers, documentation and working methods used in practice. Students carry an engagement from scope to certification readiness, and every step is checked rather than simply marked complete.</Head>
            <Points items={PROGRAMME} />
            <p className="mt-12 max-w-[900px] text-[16px] text-[#B4C0E4]">
              grcmentor is a product of {PARENT_COMPANY}, a member of the NVIDIA Inception program, which supports the AI-assisted grading and feedback we are bringing to GRC learners.
            </p>
          </div>
        </section>
        <Standard />
        <Assessment />
        <Roles />
        <Implementation />
        <Costs />
        <Pathway />
        <Benefits />
        <Graduates />
        <Department />
        <Tracks />
        <Terms />
        <Partner />
      </main>
      <SiteFooter />
    </div>
  );
}
