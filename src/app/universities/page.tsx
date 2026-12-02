import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHead } from "@/components/ui/primitives";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Nav, SiteFooter } from "@/components/landing/chrome";
import { SOFT_TONES } from "@/lib/tones";
import { PARTNER_PRICE } from "@/lib/billing";
import { PARENT_COMPANY } from "@/lib/inception";
import { CERT_DISCLAIMER, CONTACT } from "@/lib/legal";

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
// describe things GRC 101 does not do, so they are not here. Commercial terms (fee, incentive tiers, stipends) are the
// partnership deck's figures.

/** TODO(owner): the named graduate stories stay off the page until each person has agreed in writing to appear. */
const GRADUATES_CONSENT_CONFIRMED: boolean = false;

const W = "max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6";
const CARD = "bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-card";
const MONO_TAG = "inline-block font-mono text-[11px] font-medium tracking-[0.04em] text-indigo-600 bg-indigo-50 rounded px-1.5 py-0.5";
const KICKER = "font-mono text-[11px] font-semibold tracking-[0.08em] uppercase";
const PROPOSAL_HREF = "/waitlist?audience=university";
const PARTNER_MAIL = `mailto:${CONTACT.partners}?subject=University%20partnership%20enquiry`;
const BTN = "focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl text-[14px] font-semibold tracking-tight no-underline active:scale-[0.98] transition-[background-color,transform]";

type Card = { title: string; icon: IconName; tone: string; body: string };

const WHY: Card[] = [
  { title: "Structured learning", icon: "calendar", tone: "indigo", body: "A defined 12-week programme with a due date for every task, feedback at every step and an AI mentor students can ask as they work." },
  { title: "Complement the curriculum", icon: "book", tone: "emerald", body: "Students build practical, industry-relevant GRC knowledge alongside your academic programmes." },
  { title: "Professional exposure", icon: "briefcase", tone: "violet", body: "Students use the processes, registers, documentation and working methods real GRC functions use." },
  { title: "Internship pathway", icon: "treeDown", tone: "amber", body: "A structured route through which eligible students can be assessed for internships at GRC Department." },
  { title: "Career preparedness", icon: "chart", tone: "sky", body: "The partnership strengthens your industry engagement and prepares students for GRC careers." },
  { title: "Transparent framework", icon: "handshake", tone: "rose", body: "The commercial and operational terms of your participation are set out clearly from the start." },
];

const PROGRAMME: Card[] = [
  { title: "Real-world task experience", icon: "desk", tone: "indigo", body: "Students join a Group GRC Office and work tasks for a simulated call-centre operator in Manila: files, inboxes, registers and policies, not slides." },
  { title: "A 12-week working rhythm", icon: "calendar", tone: "violet", body: "25 tasks, each with its own due date, week by week, like a real engagement. The cohort's start date is agreed with you." },
  { title: "Decisions with no clean answer", icon: "target", tone: "emerald", body: "113 judgement calls on access, privacy, risk and evidence, each followed by the option a professional would back, and why." },
  { title: "Feedback on every step", icon: "history", tone: "amber", body: "Each check tells the student what they got right and what they missed, so they improve as they go." },
  { title: "Real, measurable impact", icon: "ribbon", tone: "rose", body: "Completed work builds into a CV, credential badges and a verifiable certificate." },
  { title: "One learner dashboard", icon: "gauge", tone: "sky", body: "Students see their progress and their next step. The Working Desk sets out each week's tasks, and the Career view shows how their work maps to entry-level GRC roles." },
];

const STANDARD: { tag: string; body: string }[] = [
  { tag: "The management system", body: "Scope, gap analysis, risk assessment and treatment, internal audit and certification readiness, worked end to end." },
  { tag: "93 Annex A controls", body: "Every control is worked across 13 control sprints, ending in a Statement of Applicability." },
  { tag: "5 Tech Labs", body: "Mandatory hands-on labs where students examine technical evidence themselves." },
  { tag: "113 decisions", body: "Judgement calls where two options look right and the student has to commit to one." },
];

// `grc101`: the two sectors GRC 101's organisations come from, as on the landing page.
const INDUSTRIES: [string, boolean?][] = [
  ["Business process outsourcing", true], ["Education", true], ["Technology & IT services"], ["Banking & financial services"],
  ["Healthcare & life sciences"], ["Legal & consulting services"], ["E-commerce & retail"], ["Manufacturing & industrial"],
  ["Government & public sector"], ["Transportation & logistics"], ["Media & telecommunications"], ["Energy & utilities"],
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
  { title: "Enrolment and onboarding", body: "Students enrol through your university's referral link and receive onboarding instructions and an access code.", out: "Enrolled students with access" },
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

const TIERS: { pct: string; at: string; fill: string; top?: boolean }[] = [
  { pct: "2%", at: "75 enrolments", fill: "30%" },
  { pct: "5%", at: "150 enrolments", fill: "60%" },
  { pct: "8%", at: "250+ enrolments", fill: "100%", top: true },
];

const PATH: [string, string][] = [
  ["grcmentor", "Structured GRC skill development through GRC 101."],
  ["Interview", "Students interview to be considered for practical opportunities with GRC Department."],
  ["GRC Department internship", "Students who qualify through the interview can join the internship programme."],
  ["Professional engagement", "Successful interns may be considered for further engagement, depending on performance."],
];

const STIPEND: { big: string; unit: string; label: string; note: string }[] = [
  { big: "6", unit: "months", label: "Paid internship", note: "Paid by GRC Department" },
  { big: "$100", unit: "/ month", label: "Months 1 to 3", note: "Stipend" },
  { big: "$150", unit: "/ month", label: "Months 4 to 6", note: "Stipend" },
  { big: "$250–400", unit: "/ month", label: "After the internship", note: "Possible where a role is offered. Not guaranteed." },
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
  { title: "University review and approval", icon: "clipboard", tone: "indigo", body: "We send you a tailored partnership proposal to route through your relevant authorities." },
  { title: "Cohort planning", icon: "calendarCheck", tone: "emerald", body: "We confirm points of contact and agree the 12-week cohort schedule around your academic calendar." },
  { title: "Student outreach and enrolment", icon: "users", tone: "violet", body: "Launch through your official channels, and students enrol with your university's referral link." },
];

const GRID_BG = (alpha: number, size = 44) => ({
  backgroundImage: `linear-gradient(rgba(255,255,255,${alpha}) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,${alpha}) 1px, transparent 1px)`,
  backgroundSize: `${size}px ${size}px`,
});

function Check() {
  return (
    <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
      <Icon name="check" size={12} />
    </span>
  );
}

function IconCards({ items, numbered }: { items: Card[]; numbered?: boolean }) {
  return (
    <Stagger className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((c, i) => (
        <StaggerItem key={c.title} className={`group relative ${CARD} p-6 transition-all duration-300 hover:-translate-y-1 hover:ring-indigo-200/80`}>
          {numbered && (
            <span className="absolute top-5 right-6 font-mono text-[13px] font-semibold tabular-nums text-slate-300 transition-colors group-hover:text-indigo-400">
              {String(i + 1).padStart(2, "0")}
            </span>
          )}
          <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${SOFT_TONES[c.tone]}`}>
            <Icon name={c.icon} size={20} />
          </span>
          <h3 className="mt-4 text-[16px] font-semibold tracking-tight text-slate-900">{c.title}</h3>
          <p className="mt-2 text-[13.5px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{c.body}</p>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

function Hero() {
  const stats: [string, string][] = [
    ["12", "Week cohort"], ["25", "Tasks"], ["93", "Annex A controls"],
    [PARTNER_PRICE, "Per student · one-time"], ["216", "Checked steps"], ["Up to 8%", "University incentive"],
  ];
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 opacity-[0.5]" style={{ backgroundImage: "linear-gradient(rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.035) 1px, transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)" }} />
        <div className="absolute -top-24 left-1/3 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.18), transparent 70%)" }} />
        <div className="absolute top-10 right-10 w-[380px] h-[380px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.14), transparent 70%)" }} />
        <div className="absolute -bottom-10 left-10 w-[320px] h-[320px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(16,185,129,0.10), transparent 70%)" }} />
      </div>
      <div className={`relative ${W} pt-14 md:pt-20 pb-12 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-14 items-center`}>
        <div>
          <div className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-white ring-1 ring-slate-200/70 text-[12px] font-medium text-slate-600 tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> University partnerships
          </div>
          <h1 className="mt-5 text-[40px] md:text-[56px] font-semibold tracking-[-0.035em] text-slate-900 leading-[1.04]" style={{ textWrap: "balance" }}>
            Build job-ready <span className="text-indigo-600">GRC talent</span> on your campus, through real work.
          </h1>
          <p className="mt-5 text-[16px] md:text-[17px] text-slate-500 leading-relaxed tracking-tight max-w-xl" style={{ textWrap: "pretty" }}>
            grcmentor gives your students a structured 12-week Governance, Risk and Compliance programme. They work a simulated
            enterprise engagement on ISO/IEC 27001, every step is checked and gets feedback at once, and there is a defined route
            into live GRC work at GRC Department. Your university facilitates. We deliver.
          </p>
          <div className="mt-7 flex items-center gap-3 flex-wrap">
            <Link href={PROPOSAL_HREF} className={`${BTN} bg-indigo-600 text-white hover:bg-indigo-700 shadow-[0_8px_24px_-8px_rgba(79,70,229,0.7)]`}>
              Request a partnership proposal <Icon name="arrowRight" size={15} />
            </Link>
            <a href="#how" className={`${BTN} bg-white ring-1 ring-slate-200/70 text-slate-700 hover:bg-slate-50`}>See how the partnership works</a>
          </div>
          <div className="mt-9 max-w-xl flex items-start gap-3.5 rounded-2xl bg-white ring-1 ring-indigo-200 shadow-card px-4 py-4">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${SOFT_TONES.emerald}`}><Icon name="book" size={20} /></span>
            <div>
              <div className="text-[14px] font-semibold tracking-tight text-slate-900">Complements your curriculum. It doesn&apos;t replace it.</div>
              <p className="mt-0.5 text-[13px] text-slate-500 leading-relaxed tracking-tight">
                Your curriculum, examinations, assessment and award requirements stay exactly as they are. Your faculty don&apos;t teach or mentor anything.
              </p>
            </div>
          </div>
        </div>

        <aside aria-label="Partnership at a glance" className="overflow-hidden rounded-[20px] bg-white ring-1 ring-slate-200/70 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.25)]">
          <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-5 py-3.5">
            <span className={`${KICKER} text-slate-600`}>Partnership at a glance</span>
            <span className="rounded-[3px] bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">GRC 101</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3">
            {stats.map(([big, label]) => (
              <div key={label} className="border-b border-r border-slate-200/80 p-5 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r sm:[&:nth-child(3n)]:border-r-0">
                <div className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">{big}</div>
                <div className="mt-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">{label}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2">
            {([["Your university", ["Approves the partnership", "Tells eligible students", "Supports outreach"], "bg-emerald-500"], ["grcmentor", ["Delivers the programme", "Checks every step", "Runs the internship pathway"], "bg-indigo-500"]] as [string, string[], string][]).map(([who, does, dot], i) => (
              <div key={who} className={`px-5 py-4 ${i === 0 ? "border-r border-slate-200/80" : ""}`}>
                <div className={`${KICKER} text-slate-500`}>{who}</div>
                <ul className="mt-2.5 space-y-2 text-[13px] text-slate-700 tracking-tight">
                  {does.map((d) => (
                    <li key={d} className="flex items-center gap-2"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />{d}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-indigo-100 bg-indigo-50 px-5 py-3.5 text-[13px] font-medium text-indigo-700 tracking-tight">
            Approval usually takes 1 to 2 weeks, depending on your internal process.
          </div>
        </aside>
      </div>

      <div className={`relative ${W} pb-14 flex flex-wrap justify-center gap-2.5`}>
        {["ISO/IEC 27001:2022", "All 93 Annex A controls", "5 Tech Labs", "Verifiable certificate"].map((s) => (
          <span key={s} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white ring-1 ring-slate-200/70 text-[13px] font-medium text-slate-700 tracking-tight shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {s}
          </span>
        ))}
        <span className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white ring-1 ring-lime-200 text-[13px] font-medium text-lime-800 tracking-tight">
          <span className="w-1.5 h-1.5 rounded-full bg-[#76b900]" /> NVIDIA Inception Program member
        </span>
      </div>
    </section>
  );
}

function Standard() {
  return (
    <section className="relative overflow-hidden border-y border-white/5 text-white" style={{ background: "linear-gradient(180deg, #0b1120 0%, #0f172a 55%, #0b1120 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={GRID_BG(0.8)} />
      <div className="pointer-events-none absolute -top-24 left-1/4 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.22), transparent 70%)" }} />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18), transparent 70%)" }} />
      <div className={`relative ${W} py-20`}>
        <SectionHead dark eyebrow="Standard and setting" icon="shield" sub="GRC 101 works one standard properly: ISO/IEC 27001:2022, from scope to certification readiness. More standards and frameworks come in GRC 301 and GRC 501.">
          Built on the standard <span className="text-indigo-400">employers certify against</span>
        </SectionHead>
        <Stagger className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STANDARD.map((s) => (
            <StaggerItem key={s.tag} className="rounded-2xl bg-white/[0.04] ring-1 ring-white/10 p-5">
              <span className="inline-block rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-200 ring-1 ring-white/15">{s.tag}</span>
              <p className="mt-3 text-[13.5px] leading-relaxed tracking-tight text-slate-300" style={{ textWrap: "pretty" }}>{s.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <div className="mt-14 text-center">
          <h3 className="text-[19px] font-semibold tracking-tight">One engagement, skills that carry to every sector</h3>
          <p className="mx-auto mt-2 max-w-2xl text-[14px] leading-relaxed tracking-tight text-slate-300" style={{ textWrap: "pretty" }}>
            Students work inside a business process outsourcer, with worked examples from an education technology platform holding student data.
          </p>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          {INDUSTRIES.map(([label, in101]) => (
            <span key={label} className={`inline-flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-medium tracking-tight ${in101 ? "bg-emerald-400/10 text-emerald-100 ring-1 ring-emerald-400/60" : "bg-white/[0.06] text-slate-200 ring-1 ring-white/10"}`}>
              {label}
              {in101 && <span className="rounded-full bg-emerald-500 px-1.5 py-px text-[10px] font-semibold text-white">In GRC 101</span>}
            </span>
          ))}
        </div>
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
    <section className="bg-white">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Assessment and quality assurance" icon="checkCircle" sub="Work is checked throughout the engagement, not only at the end, and every student in the cohort is held to the same answer key.">
          Checked at every step, <span className="text-indigo-600">to one standard</span>
        </SectionHead>
        <div className="mt-10 grid md:grid-cols-2 gap-4">
          {stages.map((s) => (
            <div key={s.title} className={`${CARD} p-6`}>
              <span className={`${KICKER} text-indigo-600`}>{s.k}</span>
              <h3 className="mt-2 text-[19px] font-semibold tracking-tight text-slate-900">{s.title}</h3>
              <p className="mt-2 text-[13.5px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid md:grid-cols-[1.1fr_1fr] gap-4">
          <div className="rounded-2xl bg-[#F4F5F8] px-6 py-5">
            <div className="text-[14.5px] font-semibold tracking-tight text-slate-900">No person grades student work</div>
            <p className="mt-1 text-[13.5px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>
              A cohort of 30 and a cohort of 300 are checked the same way, and no student waits on a reviewer. You are not asked to supply markers or mentors.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F4F5F8] px-6 py-5">
            <div className="text-[14.5px] font-semibold tracking-tight text-slate-900">A certificate that can be verified</div>
            <p className="mt-1 text-[13.5px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>
              Issued only at 100% completion, with a public verification link and a three-year validity.
            </p>
          </div>
        </div>
        <p className="mx-auto mt-6 max-w-3xl text-center text-[12.5px] leading-relaxed text-slate-500">{CERT_DISCLAIMER}</p>
      </div>
    </section>
  );
}

function Roles() {
  return (
    <section id="how" className="scroll-mt-20 bg-[#F4F5F8] border-t border-slate-200/60">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Roles and responsibilities" icon="users" sub="Your university's role is institutional facilitation. You won't need to deliver the grcmentor programme or provide technical mentorship unless we agree that separately.">
          Your university facilitates. <span className="text-indigo-600">We deliver.</span>
        </SectionHead>
        <div className="mt-10 grid lg:grid-cols-[0.85fr_1.15fr] gap-4">
          <div className={`${CARD} flex flex-col rounded-[20px] p-7`}>
            <span className={`${KICKER} text-slate-500`}>Your university</span>
            <h3 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em] text-slate-900">An institutional facilitation role</h3>
            <div className="mt-4">
              {UNI_ROLE.map(([t, d], i) => (
                <div key={t} className="flex gap-3.5 border-t border-slate-100 py-[18px]">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-50 font-mono text-[12px] font-semibold text-emerald-700">{i + 1}</span>
                  <div>
                    <div className="text-[14.5px] font-semibold tracking-tight text-slate-900">{t}</div>
                    <div className="mt-0.5 text-[13px] text-slate-500 leading-relaxed tracking-tight">{d}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-auto rounded-xl bg-[#F4F5F8] px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-500">
              Your role complements your existing academic activities. It doesn&apos;t replace or change your curriculum, examinations, assessment or award requirements.
            </p>
          </div>
          <div className="bg-brand-gradient relative overflow-hidden rounded-[20px] p-7 text-white">
            <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={GRID_BG(0.9, 30)} />
            <div className="relative">
              <span className={`${KICKER} text-indigo-200`}>grcmentor</span>
              <h3 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em]">We run the programme end to end</h3>
              <div className="mt-4 grid sm:grid-cols-2 gap-x-6">
                {OUR_ROLE.map(([t, d], i) => (
                  <div key={t} className="flex gap-3.5 border-t border-white/15 py-3.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/15 font-mono text-[12px] font-semibold">{i + 1}</span>
                    <div>
                      <div className="text-[14.5px] font-semibold tracking-tight">{t}</div>
                      <div className="mt-0.5 text-[13px] text-indigo-100 leading-relaxed tracking-tight">{d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Implementation() {
  return (
    <section className="bg-white">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Implementation" icon="list" sub="GRC 101 runs as a 12-week cohort. We agree the cohort schedule with you before it starts, and plan it around your academic calendar.">
          From approval to cohort review in <span className="text-indigo-600">seven phases</span>
        </SectionHead>
        {/* Phase 5, the 12 weeks themselves, takes two columns, so seven phases tile a four-column grid with no hole. */}
        <Stagger className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PHASES.map((p, i) => {
            const main = i === 4;
            return (
              <StaggerItem key={p.title} className={`flex flex-col rounded-2xl p-5 ${main ? "lg:col-span-2 bg-indigo-50/60 ring-[1.5px] ring-indigo-500 shadow-card" : CARD}`}>
                <div className="flex items-center justify-between">
                  <span className={`${KICKER} text-indigo-600`}>Phase {i + 1}</span>
                  {main && <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">12 weeks</span>}
                </div>
                <h3 className="mt-2 text-[15px] font-semibold tracking-tight text-slate-900">{p.title}</h3>
                <p className="mt-1.5 flex-1 text-[13px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{p.body}</p>
                <div className="mt-3.5 border-t border-dashed border-slate-200 pt-2.5 font-mono text-[10.5px] font-medium tracking-[0.02em] text-slate-600">
                  <span className="text-slate-400">OUTPUT · </span>{p.out}
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-5 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {TIMING.map(([k, v]) => (
            <div key={k} className="border-b border-r border-slate-100 px-4 py-3.5 lg:border-b-0 last:border-r-0">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">{k}</div>
              <div className="mt-1 text-[13px] text-slate-800 tracking-tight">{v}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Costs() {
  return (
    <section id="costs" className="scroll-mt-20" style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Costs and incentives" icon="chart" sub="Students pay a one-time fee for full track access. Your university earns an incentive linked to the number of qualifying enrolments that come through the partnership.">
          One student fee. <span className="text-indigo-600">An incentive for your university.</span>
        </SectionHead>
        <div className="mt-10 grid lg:grid-cols-[0.9fr_1.1fr] gap-4">
          <div className={`${CARD} flex flex-col p-7`}>
            <span className={MONO_TAG}>PARTNER PROGRAMME FEE</span>
            <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[52px] font-semibold leading-none tracking-[-0.04em] text-slate-900 tabular-nums">{PARTNER_PRICE}</span>
              <span className="text-[15px] font-medium text-slate-500">USD per student · one-time</span>
            </div>
            <p className="mt-3 text-[14px] text-slate-500 leading-relaxed tracking-tight">This covers each student&apos;s place on the structured GRC 101 programme.</p>
            <ul className="mt-5 mb-5 space-y-3">
              {["Full access to the GRC 101 track", "No subscription or recurring charge", "Paid at enrolment through your university's referral link", "No cost to the university"].map((c) => (
                <li key={c} className="flex items-start gap-2.5 text-[14px] text-slate-700 tracking-tight"><Check />{c}</li>
              ))}
            </ul>
            <p className="mt-auto rounded-xl bg-[#F4F5F8] px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-500">
              The payer, invoicing, taxes, payment schedule and refund or cancellation terms are confirmed in the partnership agreement.
            </p>
          </div>
          <div className={`${CARD} flex flex-col p-7`}>
            <span className={MONO_TAG}>UNIVERSITY PARTNERSHIP INCENTIVE</span>
            <h3 className="mt-3 text-[22px] font-semibold tracking-[-0.025em] text-slate-900">The incentive grows with qualifying enrolments</h3>
            <p className="mt-2 text-[14px] text-slate-500 leading-relaxed tracking-tight">
              An institutional incentive linked to the number of qualifying student enrolments that come through your university&apos;s partnership.
            </p>
            <div className="mt-5 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TIERS.map((t) => (
                <div key={t.pct} className={`rounded-[14px] p-[18px] ${t.top ? "bg-brand-gradient text-white" : "bg-[#f3f4fb] ring-1 ring-indigo-100"}`}>
                  <div className={`text-[36px] font-semibold leading-none tracking-[-0.04em] tabular-nums ${t.top ? "" : "text-indigo-600"}`}>{t.pct}</div>
                  <div className={`mt-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${t.top ? "text-white" : "text-slate-600"}`}>{t.at}</div>
                  <div className={`mt-3 h-1.5 overflow-hidden rounded-full ${t.top ? "bg-white/25" : "bg-indigo-100"}`}>
                    <div className={`h-full rounded-full ${t.top ? "bg-white" : "bg-gradient-to-r from-indigo-500 to-violet-600"}`} style={{ width: t.fill }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-auto rounded-xl bg-[#F4F5F8] px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-500">
              We keep the qualifying enrolment records and calculate your incentive during the cohort review, then issue an incentive statement for the cohort.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pathway() {
  return (
    <section id="pathway" className="scroll-mt-20 bg-white">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="GRC Department" icon="treeDown" sub="GRC Department is the practical, industry-oriented arm of the pathway. After GRC 101, selected students work on live GRC engagements there, which reinforces what they learned in the programme.">
          Where learning <span className="text-indigo-600">becomes practice</span>
        </SectionHead>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-8">
          {PATH.map(([t, d], i) => {
            const last = i === PATH.length - 1;
            return (
              <div key={t} className="px-2.5">
                <div className="mb-4 flex items-center">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-[13px] font-semibold ring-[1.5px] ring-indigo-500 ${last ? "bg-indigo-600 text-white" : "bg-white text-indigo-600"}`}>{i + 1}</span>
                  {!last && <span className="ml-1.5 hidden h-0.5 flex-1 lg:block" style={{ background: "repeating-linear-gradient(90deg, #a5b4fc 0 6px, transparent 6px 12px)" }} />}
                </div>
                <span className={`${KICKER} text-slate-500`}>Stage {i + 1}</span>
                <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">{t}</h3>
                <p className="mt-1.5 text-[13.5px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{d}</p>
              </div>
            );
          })}
        </div>
        <div className={`mt-8 grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-[20px] ${CARD}`}>
          {STIPEND.map((s, i) => (
            <div key={s.label} className={`border-b border-r border-slate-100 p-6 lg:border-b-0 ${i === STIPEND.length - 1 ? "border-r-0 bg-[#F4F5F8]" : ""} ${i === 1 ? "border-r-0 lg:border-r" : ""}`}>
              <div className="text-[30px] font-semibold leading-none tracking-[-0.035em] text-slate-900 tabular-nums">
                {s.big} <span className="text-[13px] font-medium tracking-normal text-slate-500">{s.unit}</span>
              </div>
              <div className="mt-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">{s.label}</div>
              <div className="mt-1.5 text-[12.5px] text-slate-500">{s.note}</div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-start gap-3.5 rounded-2xl bg-amber-50 px-[18px] py-4 text-amber-800 ring-1 ring-amber-200">
          <Icon name="alertTriangle" size={20} className="mt-px shrink-0" />
          <div>
            <div className="text-[14px] font-semibold tracking-tight">Consideration is not automatic</div>
            <p className="mt-0.5 text-[13.5px] leading-relaxed tracking-tight">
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
    <section className="bg-[#F4F5F8] border-t border-slate-200/60">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Benefits" icon="ribbon">
          Value for your university <span className="text-indigo-600">and your students</span>
        </SectionHead>
        <div className="mt-10 grid lg:grid-cols-[1fr_1.4fr] gap-4">
          <div className={`${CARD} p-7`}>
            <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${SOFT_TONES.indigo}`}><Icon name="book" size={20} /></span>
            <h3 className="mt-4 text-[19px] font-semibold tracking-tight text-slate-900">For your university</h3>
            <ul className="mt-3">
              {FOR_UNI.map((b) => (
                <li key={b} className="flex items-start gap-2.5 border-t border-slate-100 py-3.5 text-[14px] leading-normal text-slate-700 tracking-tight first:border-t-0"><Check />{b}</li>
              ))}
            </ul>
          </div>
          <div className={`${CARD} p-7`}>
            <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${SOFT_TONES.emerald}`}><Icon name="users" size={20} /></span>
            <h3 className="mt-4 text-[19px] font-semibold tracking-tight text-slate-900">For your students</h3>
            <div className="mt-3 grid sm:grid-cols-2 gap-x-5">
              {FOR_STUDENTS.map(([t, d]) => (
                <div key={t} className="border-t border-slate-100 py-2.5">
                  <div className="text-[14px] font-semibold tracking-tight text-slate-900">{t}</div>
                  <div className="mt-0.5 text-[13px] text-slate-500 leading-normal tracking-tight">{d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Avatar({ initials, large }: { initials: string; large?: boolean }) {
  return (
    <div className={`grid place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 font-semibold text-indigo-700 ${large ? "h-16 w-16 text-[20px]" : "h-11 w-11 text-[15px]"}`}>{initials}</div>
  );
}

function Wordmark({ className = "" }: { className?: string }) {
  return <span className={className}>grc<span className="text-indigo-400">department</span></span>;
}

function Graduates() {
  return (
    <section className="bg-white">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Graduate outcomes" icon="sparkle" sub="Fresh cybersecurity graduates from universities in several countries have completed GRC 101 and now work with GRC Department.">
          From fresh graduate to <span className="text-indigo-600">GRC professional</span>
        </SectionHead>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {JOURNEY.map(([t, d], i) => {
            const end = i === JOURNEY.length - 1;
            return (
              <div key={t} className={`rounded-2xl bg-white p-[18px] shadow-card ${end ? "ring-[1.5px] ring-emerald-500" : "ring-1 ring-slate-200/70"}`}>
                <span className={`${KICKER} ${end ? "text-emerald-700" : "text-indigo-600"}`}>Step {i + 1}</span>
                <h3 className="mt-1.5 text-[15px] font-semibold tracking-tight text-slate-900">{t}</h3>
                <p className="mt-1.5 text-[13px] text-slate-500 leading-relaxed tracking-tight">{d}</p>
              </div>
            );
          })}
        </div>

        {GRADUATES_CONSENT_CONFIRMED && (
          <>
            <div className="mt-4 grid md:grid-cols-[0.8fr_1.2fr] overflow-hidden rounded-[20px] bg-white ring-[1.5px] ring-indigo-300 shadow-card">
              <div className="border-b border-indigo-100 p-7 md:border-b-0 md:border-r" style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
                <span className={MONO_TAG}>FEATURED STORY</span>
                <div className="mt-4"><Avatar initials={FEATURED.initials} large /></div>
                <h3 className="mt-3.5 text-[24px] font-semibold tracking-[-0.03em] text-slate-900">{FEATURED.name}</h3>
                <div className="mt-0.5 text-[14px] text-slate-500">{FEATURED.university}</div>
                <div className="mt-5 rounded-[14px] bg-white px-4 py-3.5 ring-1 ring-slate-200/70">
                  <span className={`${KICKER} text-slate-500`}>Now working at</span>
                  <div className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-slate-900">grc<span className="text-indigo-500">department</span></div>
                  <div className="mt-0.5 text-[12.5px] text-emerald-700">GRC 101 graduate</div>
                </div>
              </div>
              <div className="p-7">
                {([
                  ["Starting point", `Came from ${FEATURED.university} with academic grounding, but no hands-on experience of how GRC work is done inside organisations.`],
                  ["In GRC 101", "Worked through simulated engagements on grcmentor, with checked deliverables at each stage."],
                  ["Outcome", "Completed GRC 101, cleared the GRC Department interview and now does GRC work for live clients."],
                ] as [string, string][]).map(([k, p], i) => {
                  const end = i === 2;
                  return (
                    <div key={k} className={`relative ml-1.5 border-l-2 pb-[18px] pl-[22px] ${end ? "border-transparent" : "border-indigo-100"}`}>
                      <span className={`absolute -left-[7px] top-0.5 h-3 w-3 rounded-full ring-2 ${end ? "bg-emerald-500 ring-emerald-500" : "bg-white ring-indigo-500"}`} />
                      <span className={`${KICKER} ${end ? "text-emerald-700" : "text-indigo-600"}`}>{k}</span>
                      <p className="mt-1 text-[14.5px] text-slate-700 leading-relaxed tracking-tight">{p}</p>
                    </div>
                  );
                })}
                <p className="rounded-xl bg-indigo-50 px-4 py-3.5 text-[14px] font-medium leading-normal text-indigo-700 tracking-tight">
                  From {FEATURED.university} to live GRC delivery: {FEATURED.name.split(" ")[0]} completed GRC 101 on grcmentor and now works with GRC Department.
                </p>
              </div>
            </div>
            <h3 className="mt-10 text-center text-[17px] font-semibold tracking-[-0.02em] text-slate-900">More graduates now working with GRC Department</h3>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              {GRADUATES.map((g) => (
                <div key={g.name} className={`${CARD} flex flex-col p-5`}>
                  <Avatar initials={g.initials} />
                  <h4 className="mt-3 text-[15.5px] font-semibold tracking-tight text-slate-900">{g.name}</h4>
                  <div className="mt-0.5 text-[12.5px] text-slate-500">{g.university}</div>
                  <p className="mt-3 flex-1 text-[13px] text-slate-500 leading-relaxed tracking-tight">Completed GRC 101 on grcmentor, then cleared the GRC Department interview.</p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5 font-mono text-[10.5px] font-medium tracking-[0.04em]">
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">GRC 101</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">Now at GRC Department</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mt-10 grid md:grid-cols-2 overflow-hidden rounded-[20px] ring-1 ring-slate-200/70 shadow-card">
          <div className="p-8 text-white" style={{ background: "linear-gradient(160deg, #0b1120 0%, #1e1b4b 100%)" }}>
            <span className="inline-block rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.04em] text-indigo-200">WHERE OUR GRADUATES WORK</span>
            <div className="mt-4"><Wordmark className="text-[28px] font-semibold tracking-[-0.03em]" /></div>
            <span className={`${KICKER} mt-3.5 block text-indigo-300`}>Remote GRC delivery</span>
            <p className="mt-1.5 text-[18px] font-semibold leading-snug tracking-[-0.02em]">Governance, risk and compliance specialists in your time zone, wherever you operate.</p>
            <p className="mt-2.5 text-[14px] leading-relaxed tracking-tight text-slate-300">
              Audit-ready GRC work delivered as discrete, scoped services. Graduates apply what they practised in GRC 101 to live client work.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {([["320", "Catalogue services"], ["16", "Delivery categories"], ["4 hrs", "Daily working overlap"]] as [string, string][]).map(([b, l]) => (
                <div key={l} className="rounded-xl bg-white/[0.06] p-3.5 ring-1 ring-white/10">
                  <div className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{b}</div>
                  <div className="mt-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-slate-400">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white p-8">
            <span className={`${KICKER} text-slate-500`}>Sample services · 320 in the catalogue</span>
            <div className="mt-1">
              {SERVICES.map(([code, name, cat]) => (
                <div key={code} className="flex items-center gap-3.5 border-b border-slate-100 py-3.5">
                  <span className="grid h-9 w-12 shrink-0 place-items-center rounded-lg bg-slate-900 font-mono text-[12px] font-semibold text-white">{code}</span>
                  <div>
                    <div className="text-[14.5px] font-semibold tracking-tight text-slate-900">{name}</div>
                    <div className="mt-0.5 text-[12.5px] text-slate-500">{cat}</div>
                  </div>
                </div>
              ))}
            </div>
            <a href="https://grcdepartment.com" target="_blank" rel="noopener noreferrer" className="focus-ring mt-4 inline-flex items-center gap-1.5 rounded-md text-[14px] font-semibold text-indigo-600 no-underline hover:text-indigo-700">
              All services on grcdepartment.com <Icon name="arrowUpRight" size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Learning tracks" icon="rocket" sub="GRC 101 is the foundation track offered through university partnerships. Later tracks can be extended to your university by mutual agreement as they become available.">
          A progression from <span className="text-indigo-600">practitioner to leader</span>
        </SectionHead>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRACKS.map((t) => (
            <div key={t.code} className={`flex flex-col overflow-hidden rounded-2xl p-6 text-white ring-1 ring-white/10 ${t.live ? "bg-brand-gradient" : ""}`} style={t.live ? undefined : { background: "linear-gradient(160deg, #1e1b4b 0%, #0f172a 100%)" }}>
              <span className="self-start rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-wide text-indigo-200 ring-1 ring-white/15">{t.tag}</span>
              <h3 className="mt-3.5 text-[24px] font-semibold tracking-[-0.03em]">{t.code}</h3>
              <div className="mt-0.5 text-[13.5px] text-indigo-200">{t.role}</div>
              <p className="mt-3 flex-1 text-[13.5px] leading-relaxed tracking-tight text-indigo-50/90" style={{ textWrap: "pretty" }}>{t.body}</p>
              <div className={`mt-5 flex h-10 items-center justify-center rounded-xl text-[13px] font-semibold tracking-tight ${t.live ? "bg-white text-indigo-700" : "bg-white/10 text-indigo-100/85 ring-1 ring-white/15"}`}>{t.foot}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Terms() {
  return (
    <section id="terms" className="scroll-mt-20 bg-[#F4F5F8] border-t border-slate-200/60">
      <div className={`${W} py-20`}>
        <SectionHead eyebrow="Partnership terms" icon="handshake" sub="A summary of the proposed agreement. The full terms, including the term period and governing law, are set out in your university's partnership agreement.">
          Thirteen terms that <span className="text-indigo-600">frame the collaboration</span>
        </SectionHead>
        <div className="mx-auto mt-10 grid max-w-[900px] md:grid-cols-2 gap-2.5 items-start">
          {TERMS.map(([t, a], i) => (
            <details key={t} className="group rounded-2xl bg-white ring-1 ring-slate-200">
              <summary className="focus-ring flex cursor-pointer list-none items-center gap-3 rounded-2xl px-[18px] py-4 [&::-webkit-details-marker]:hidden">
                <span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-600">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 text-[14.5px] font-semibold tracking-tight text-slate-900">{t}</span>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500 transition-transform duration-200 group-open:rotate-45 group-open:bg-indigo-50 group-open:text-indigo-600">
                  <Icon name="plus" size={14} />
                </span>
              </summary>
              <div className="px-[18px] pb-4 text-[13.5px] text-slate-500 leading-relaxed tracking-tight">{a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Partner() {
  return (
    <section id="partner" className="scroll-mt-20 bg-white">
      <div className={`${W} pt-20 pb-16`}>
        <SectionHead eyebrow="Next steps" icon="arrowRight">
          Let&apos;s build job-ready GRC talent <span className="text-indigo-600">together</span>
        </SectionHead>
        <IconCards items={NEXT} numbered />
        <div className="bg-brand-gradient relative mt-12 overflow-hidden rounded-3xl px-8 py-12 text-center text-white md:px-14 md:py-14">
          <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={GRID_BG(0.9, 30)} />
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-tight">Bring GRC 101 to your students</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-[15px] tracking-tight text-indigo-100/90" style={{ textWrap: "pretty" }}>
            Tell us about your university and we&apos;ll send you a partnership proposal with the cohort plan, commercial terms and agreement summary.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link href={PROPOSAL_HREF} className={`${BTN} h-12 px-6 bg-white text-indigo-700 hover:bg-indigo-50 shadow-sm`}>
              Request a partnership proposal <Icon name="arrowRight" size={15} />
            </Link>
            <a href={PARTNER_MAIL} className={`${BTN} h-12 px-6 bg-white/[0.12] text-white ring-1 ring-white/30 hover:bg-white/20`}>
              <Icon name="mail" size={15} /> {CONTACT.partners}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function UniversitiesPage() {
  return (
    <div className="site-zoom min-h-screen bg-[#FAFAF7]">
      <Nav cta={{ href: "#partner", label: "Partner with us" }} />
      <Hero />
      <section className="bg-white">
        <div className={`${W} py-20`}>
          <SectionHead eyebrow="Why partner" icon="sparkle" sub="Sound GRC practice depends as much on capable people as on frameworks and controls. This partnership helps your students build real capability, in practical ways that scale, rather than theory alone.">
            A structured bridge between <span className="text-indigo-600">academia and industry</span>
          </SectionHead>
          <IconCards items={WHY} />
        </div>
      </section>
      <section style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
        <div className={`${W} py-20`}>
          <SectionHead eyebrow="The programme" icon="sparkle" sub="GRC 101 connects concepts to the processes, registers, documentation and working methods used in practice. Students carry an engagement from scope to certification readiness, and every step is checked rather than simply marked complete.">
            Students learn GRC by <span className="text-indigo-600">doing the work</span>
          </SectionHead>
          <IconCards items={PROGRAMME} numbered />
          <p className="mx-auto mt-7 max-w-2xl text-center text-[13px] leading-relaxed text-slate-500">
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
      <Tracks />
      <Terms />
      <Partner />
      <SiteFooter />
    </div>
  );
}
