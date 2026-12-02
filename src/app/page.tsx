import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHead } from "@/components/ui/primitives";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Faq, type FaqEntry } from "@/components/landing/faq";
import { DeskDemo } from "@/components/landing/desk-demo";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import { GLOW, SOFT_TONES } from "@/lib/tones";
import { WAITLIST_MODE } from "@/lib/flags";
import { FOUNDATION_PRICE } from "@/lib/billing";
import { INCEPTION_BADGE, PARENT_COMPANY } from "@/lib/inception";
import { INTERN_DUTIES, PARTNER, PLACEMENT, eligibility, termsLine } from "@/lib/internship";

// ============ CONTENT (ported from the mockup) ============
// Industry photos served straight from the Unsplash CDN (sized + cropped via query params).
const UNSPLASH = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=70`;
// `grc101`: the two sectors GRC 101's client organisations come from (desk catalogue `orgs`).
const INDUSTRIES: { label: string; icon: IconName; tone: string; image: string; grc101?: boolean }[] = [
  { label: "Technology & IT Services", icon: "cube", tone: "sky", image: UNSPLASH("photo-1518770660439-4636190af475") },
  { label: "Banking & Financial Services", icon: "briefcase", tone: "indigo", image: UNSPLASH("photo-1554224155-6726b3ff858f") },
  { label: "Healthcare & Life Sciences", icon: "shield", tone: "emerald", image: UNSPLASH("photo-1576091160550-2173dba999ef") },
  { label: "Business Process Outsourcing", icon: "refresh", tone: "violet", image: UNSPLASH("photo-1556761175-5973dc0f32e7"), grc101: true },
  { label: "Legal & Consulting Services", icon: "book", tone: "amber", image: UNSPLASH("photo-1589829545856-d10d557cf95f") },
  { label: "E-commerce & Retail", icon: "grid", tone: "rose", image: UNSPLASH("photo-1556742049-0cfed4f6a45d") },
  { label: "Manufacturing & Industrial", icon: "layers", tone: "sky", image: UNSPLASH("photo-1581091226825-a6a2a5aee158") },
  { label: "Government & Public Sector", icon: "flag", tone: "indigo", image: UNSPLASH("photo-1529107386315-e1a2ed48a620") },
  { label: "Transportation & Logistics", icon: "send", tone: "emerald", image: UNSPLASH("photo-1519003722824-194d4455a60c") },
  { label: "Education", icon: "book", tone: "violet", image: UNSPLASH("photo-1523240795612-9a054b0db644"), grc101: true },
  { label: "Media & Telecommunications", icon: "chat", tone: "amber", image: UNSPLASH("photo-1522071820081-009f0129c71c") },
  { label: "Energy & Utilities", icon: "bolt", tone: "rose", image: UNSPLASH("photo-1466611653911-95081537e5b7") },
];

// Every line here is a claim about the product as it ships: the Working Desk, 25 tasks over
// 12 weeks, checked automatically against the answer key (no human mentor review) (backend/app/services/desk_record.py). Keep it that way.
// Amber is the internship's colour on this page and nothing else wears it.
const PROGRAM: { title: string; icon: IconName; tone: string; body: string; goal?: boolean }[] = [
  { title: "Real-world task experience", icon: "desk", tone: "indigo", body: "Join a Group GRC Office and work real tasks for GlobalConnect Customer Solutions, a call-centre operator in Manila: real files, inboxes, registers and policies, not slides." },
  { title: "A 12-week working rhythm", icon: "calendar", tone: "violet", body: "Pick your start date and your plan sets a due date for every task, week by week, like a real engagement." },
  { title: "Decisions with no clean answer", icon: "target", tone: "emerald", body: "Make 113 practitioner calls on access, privacy, risk and evidence, and see which option a professional would back, and why." },
  { title: "Feedback on every step", icon: "history", tone: "sky", body: "Each check tells you what you got right and what you missed, and every step is checked automatically against an answer key held on the server. No person grades your work." },
  { title: "Real, measurable impact", icon: "chart", tone: "rose", body: "Completed work compiles into a CV, credential badges and a verifiable certificate that proves capability." },
  { title: `Internship at ${PARTNER.name}`, icon: "briefcase", tone: "amber", goal: true, body: `When you complete GRC 101, you are placed as a GRC Intern at ${PARTNER.site}, where you do on live work what you practised in training.` },
];

const TRACKS = [
  { code: "GRC 101", title: "Foundations", years: "GRC Analyst · 0–2 years", price: FOUNDATION_PRICE, prep: "Prepares you for ISO/IEC 27001 Lead Implementer", body: `Works an ISO/IEC 27001 management system end to end: scope, gap analysis, risk, controls, internal audit and certification readiness. Then you move into a GRC Intern placement at ${PARTNER.name}.` },
  { code: "GRC 301", title: "Advanced", years: "GRC Specialist · 2–4 years", price: null, prep: null, body: "Leads risk assessments and assurance engagements across frameworks, manages third-party risk, and drives remediation to closure." },
  { code: "GRC 501", title: "Leadership", years: "GRC Leader · 5+ years", price: null, prep: null, body: "Sets GRC strategy, designs the operating model, and reports risk posture to the board and executive leadership." },
];

const FAQS: FaqEntry[] = [
  { q: "Will this help me get hired?", a: `Yes, and it does more than help. Every mentee who completes GRC 101 and meets the completion standard is placed as a GRC Intern at ${PARTNER.site}, so you leave training with a real role on your CV, not just a certificate.\n\nYour GRC 101 work also compiles into a CV, credential badges and a verifiable certificate, and the Career page shows how much of each typical entry-level GRC role your work already covers.` },
  { q: `How does the ${PARTNER.name} internship work?`, a: `When you complete GRC 101, you are offered a GRC Intern placement at ${PARTNER.name} and join the next intern intake. You support live compliance, audit, risk and policy work alongside practitioners, using what you practised in the programme.${termsLine() ? `\n\n${termsLine()}` : ""}` },
  { q: "Is the internship included in the GRC 101 price?", a: `Yes. The internship placement is included in the one-time ${FOUNDATION_PRICE} USD GRC 101 fee. There is nothing extra to pay.` },
  { q: "Who is the GRC mentorship programme for?", a: "Anyone starting or growing a career in governance, risk and compliance: students, career-changers and early-career analysts who want hands-on, job-ready experience." },
  { q: "Do I need prior experience?", a: "No. GRC 101 starts from the foundations and assumes no background; the advanced tracks build on the work you complete." },
  { q: "How does the programme actually work?", a: "You join the Group GRC Office of a simulated company and work on one engagement, ISO/IEC 27001 certification readiness at GlobalConnect Customer Solutions in Manila, over 12 weeks and 25 tasks, with worked examples from a second organisation, LearnTech. Each task is a short set of steps (check a file, make a decision, fill in a register, answer an inbox message) and every step gives you feedback. Everything is checked automatically against answer keys held on the server, and there is no human mentor review." },
  { q: "Which standards and frameworks will I learn?", a: "GRC 101 is built on ISO/IEC 27001:2022 alone, worked through every task of the engagement. Other standards and frameworks, such as SOC 2, GDPR, NIS2, PCI DSS and HIPAA, come in GRC 301 and GRC 501." },
  { q: "How long does each track take?", a: `GRC 101 runs on a 12-week plan that starts on the date you choose, followed by your internship at ${PARTNER.name}.` },
];

// ============ SECTIONS ============
const PATH: { title: string; body: string }[] = [
  { title: "Enrol in GRC 101", body: "Choose a start date. Your plan sets a due date for every task." },
  { title: "Do 12 weeks of real work", body: "Files, inboxes, registers and policies for a client organisation." },
  { title: "Complete and get assessed", body: "Every step is checked, and your work compiles into a CV, badges and a verifiable certificate." },
];

function Shield({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#92400E" />
      <path d="M8 12l3 3 5-6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        {/* faint grid texture for subtle depth */}
        <div className="absolute inset-0 opacity-[0.5]" style={{ backgroundImage: "linear-gradient(rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.035) 1px, transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)" }} />
        <div className="absolute -top-24 left-1/3 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.18), transparent 70%)" }} />
        <div className="absolute top-10 right-10 w-[380px] h-[380px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.14), transparent 70%)" }} />
      </div>
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-14 md:pt-20 pb-14 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-14 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-white ring-1 ring-slate-200/70 text-[12px] font-medium text-slate-600 tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Hands-on GRC experience · Internship included
          </div>
          <h1 className="mt-5 text-[38px] md:text-[54px] font-semibold tracking-[-0.035em] text-slate-900 leading-[1.05]" style={{ textWrap: "balance" }}>
            Train on real GRC work. <span className="text-indigo-600">Step straight into a GRC internship.</span>
          </h1>
          <p className="mt-5 text-[16px] md:text-[17px] text-slate-500 leading-relaxed tracking-tight max-w-xl" style={{ textWrap: "pretty" }}>
            Work real tasks for a simulated call-centre operator in Manila over 12 weeks, checked automatically against an answer key and aligned to ISO/IEC 27001. When you finish GRC 101, you move into a GRC Intern role at {PARTNER.name}, so the training leads directly to work.
          </p>
          <div className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-amber-50 ring-1 ring-amber-300/80 px-3.5 py-2.5 text-[14px] font-semibold tracking-tight text-amber-900">
            <Shield /> {PLACEMENT} internship placement at {PARTNER.site} on completing GRC 101
          </div>
          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <Link href={CTA_HREF} className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-700 active:scale-[0.98] transition-[background-color,transform] shadow-[0_8px_24px_-8px_rgba(79,70,229,0.7)]">
              {WAITLIST_MODE ? "Enrol now" : "Start GRC 101"} <Icon name="arrowRight" size={15} />
            </Link>
            <a href="#internship" className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white ring-1 ring-slate-200/70 text-slate-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-slate-50 active:scale-[0.98] transition-[background-color,transform]">
              How the internship works
            </a>
          </div>
          <dl className="mt-9 flex flex-wrap gap-x-9 gap-y-4">
            {[["12 weeks", "of training, a due date for every task"], ["113", "practitioner decisions"], ["1 internship", `at ${PARTNER.name} when you finish`]].map(([n, l]) => (
              <div key={n} className="max-w-[170px]">
                <dt className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 tabular-nums">{n}</dt>
                <dd className="text-[12.5px] text-slate-500 tracking-tight leading-snug">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* The path, drawn as one line that ends in the role: three steps in indigo, the destination in amber. */}
        <aside className="relative rounded-3xl bg-white ring-1 ring-slate-200/80 p-6 md:p-7 shadow-[0_28px_60px_-32px_rgba(30,27,58,0.45)]">
          <h2 className="text-[13px] font-semibold tracking-tight text-slate-500">Your path from day one to your first GRC role</h2>
          <ol className="relative mt-5">
            <span aria-hidden="true" className="absolute left-[16px] top-4 bottom-16 w-px bg-gradient-to-b from-indigo-200 via-indigo-200 to-amber-300" />
            {PATH.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 pb-5">
                <span className="relative grid h-[33px] w-[33px] shrink-0 place-items-center rounded-full bg-indigo-50 ring-1 ring-indigo-200 text-[13px] font-semibold text-indigo-700 tabular-nums">{i + 1}</span>
                <div className="pt-0.5">
                  <div className="text-[15px] font-semibold tracking-tight text-slate-900">{s.title}</div>
                  <p className="mt-0.5 text-[13px] text-slate-500 leading-relaxed tracking-tight">{s.body}</p>
                </div>
              </li>
            ))}
            <li className="relative -mx-3 flex gap-4 rounded-2xl bg-amber-50 ring-1 ring-amber-300/80 px-3 py-3.5">
              <span className="relative grid h-[33px] w-[33px] shrink-0 place-items-center rounded-full bg-amber-800 text-[13px] font-semibold text-white tabular-nums">4</span>
              <div className="pt-0.5">
                <div className="text-[15px] font-semibold tracking-tight text-amber-950">Start as a GRC Intern at {PARTNER.name}</div>
                <p className="mt-0.5 text-[13px] text-amber-900/90 leading-relaxed tracking-tight">Do live compliance, risk and policy work at {PARTNER.site}.</p>
              </div>
            </li>
          </ol>
        </aside>
      </div>
    </section>
  );
}

const JOURNEY: { title: string; body: string }[] = [
  { title: "Train", body: "Spend 12 weeks on real tasks for a simulated client organisation, with feedback on every step." },
  { title: "Complete", body: "Finish all GRC 101 tasks and meet the completion standard. Your work becomes a CV, badges and a verifiable certificate." },
  { title: "Get placed", body: `You are offered a GRC Intern placement at ${PARTNER.name} and start with the next intern intake.` },
  { title: "Work as a GRC Intern", body: "Support live compliance, audit and risk work. Your internship becomes real experience on your CV and a reference from practitioners." },
];

function Internship() {
  const who = eligibility();
  return (
    <section id="internship" className="relative overflow-hidden scroll-mt-20 text-white" style={{ background: "linear-gradient(180deg, #1e1b3a 0%, #0b1120 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
      <div className="pointer-events-none absolute -top-32 right-[8%] w-[520px] h-[520px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(252,211,77,0.10), transparent 70%)" }} />
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20 md:py-24">
        <div className="max-w-[720px]">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.14em] uppercase text-amber-300">
            <Icon name="briefcase" size={14} /> From training to a GRC role
          </div>
          <h2 className="mt-3 text-[30px] md:text-[40px] font-semibold tracking-[-0.03em] leading-[1.1]" style={{ textWrap: "balance" }}>
            Complete GRC 101. Start your internship at {PARTNER.name}.
          </h2>
          <p className="mt-4 text-[16px] text-indigo-100/75 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>
            Many courses stop at a certificate. With grcmentor, finishing GRC 101 leads to a GRC Intern placement at <strong className="font-semibold text-white">{PARTNER.site}</strong>, a working governance, risk and compliance practice. The skills you practise in the simulation are the ones you use there with real stakeholders.
          </p>
        </div>

        {/* One rail, four stops: the last one is where it was going all along. */}
        <Stagger className="relative mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <span aria-hidden="true" className="hidden lg:block absolute left-[60px] right-[calc(25%-48px)] top-[42px] h-px bg-gradient-to-r from-indigo-400/40 via-indigo-400/40 to-amber-400/80" />
          {JOURNEY.map((j, i) => {
            const goal = i === JOURNEY.length - 1;
            return (
              <StaggerItem key={j.title} className={`relative rounded-2xl p-5 md:p-6 ${goal ? "bg-amber-50 ring-1 ring-amber-300 text-amber-950" : "bg-white/[0.05] ring-1 ring-white/[0.12]"}`}>
                <span className={`relative grid h-9 w-9 place-items-center rounded-full font-mono text-[12.5px] font-semibold tabular-nums ${goal ? "bg-amber-800 text-white" : "bg-[#27244a] ring-1 ring-indigo-300/40 text-indigo-200"}`}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-[18px] font-semibold tracking-tight">{j.title}</h3>
                <p className={`mt-2 text-[14px] leading-relaxed tracking-tight ${goal ? "text-amber-900" : "text-indigo-100/70"}`} style={{ textWrap: "pretty" }}>{j.body}</p>
              </StaggerItem>
            );
          })}
        </Stagger>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-4">
          <div className="rounded-2xl bg-white/[0.05] ring-1 ring-white/[0.12] p-6 md:p-7">
            <h3 className="text-[20px] font-semibold tracking-tight">What you&apos;ll do as a GRC Intern</h3>
            <p className="mt-1 text-[14px] text-indigo-100/70 tracking-tight">The duties of the role, built on what you practised in GRC 101 and now done on live work.</p>
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
              {INTERN_DUTIES.map((d) => (
                <div key={d.title}>
                  <h4 className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-indigo-300">{d.title}</h4>
                  <ul className="mt-2.5 space-y-2">
                    {d.items.map((it) => (
                      <li key={it} className="flex gap-2 text-[13.5px] leading-snug tracking-tight text-indigo-50/90">
                        <span aria-hidden="true" className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-indigo-300/80" /> {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.05] ring-1 ring-white/[0.12] p-6 md:p-7">
            <h3 className="text-[20px] font-semibold tracking-tight">Who gets the internship</h3>
            <p className="mt-1 text-[14px] text-indigo-100/70 tracking-tight">The placement is offered to every mentee who:</p>
            <ul className="mt-4 divide-y divide-white/10">
              {who.map((w) => (
                <li key={w} className="flex gap-3 py-2.5 text-[14px] leading-snug tracking-tight text-indigo-50/90">
                  <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Icon name="check" size={12} strokeWidth={3} /></span> {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Link href={CTA_HREF} className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-amber-300 text-[#1e1b3a] text-[14px] font-semibold tracking-tight no-underline hover:bg-amber-200 active:scale-[0.98] transition-[background-color,transform]">
            Enrol in GRC 101 <Icon name="arrowRight" size={15} />
          </Link>
          <span className="text-[13px] text-indigo-100/60 tracking-tight">The internship at {PARTNER.site} is included with GRC 101 at no extra cost.</span>
        </div>
      </div>
    </section>
  );
}

/** What GRC 101 prepares for, beside the desk itself. The Lead Implementer topics are the desk's own LI-01 to LI-18
 *  extension steps; the certificate is an exam body's, and the section says so. */
function ProgramPreview() {
  return (
    <section id="program" className="scroll-mt-20 bg-[#FAFAF7]">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20 grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-14 items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.14em] uppercase text-indigo-600">
            <Icon name="ribbon" size={14} /> Program preview · GRC 101
          </div>
          <h2 className="mt-3 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] text-slate-900 leading-[1.12]" style={{ textWrap: "balance" }}>
            Prepares you for <span className="text-indigo-600">ISO/IEC 27001 Lead Implementer</span>
          </h2>
          <p className="mt-4 text-[15.5px] text-slate-500 leading-relaxed tracking-tight max-w-xl" style={{ textWrap: "pretty" }}>
            Practise the work behind the exam inside the tasks themselves. This is practice for the role and its exam: the certificate itself is awarded by an accredited exam body.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {["ISMS scope", "Risk assessment and treatment", "Statement of Applicability", "Internal audit", "Certification readiness"].map((c) => (
              <span key={c} className="inline-flex items-center h-8 px-3 rounded-full bg-white ring-1 ring-slate-200/80 text-[13px] font-medium text-slate-700 tracking-tight">{c}</span>
            ))}
          </div>
        </div>
        <DeskDemo />
      </div>
    </section>
  );
}

function Frameworks() {
  // GRC 101 is ISO/IEC 27001 only; the others come in GRC 301 and 501.
  const items = ["ISO/IEC 27001 (GRC 101)", "More standards in GRC 301 / 501"];
  return (
    <section className="bg-[#FAFAF7]">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-4 pb-10">
        <div className="flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.14em] uppercase text-slate-500">
            <Icon name="shield" size={13} className="text-emerald-500" /> Aligned with industry standards
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {items.map((f) => (
              <span
                key={f}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white ring-1 ring-slate-200/70 text-[13px] font-medium text-slate-700 tracking-tight shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:ring-slate-300 hover:-translate-y-0.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Industries() {
  return (
    <section id="industries" className="relative overflow-hidden scroll-mt-20 border-y border-white/5" style={{ background: "linear-gradient(180deg, #0b1120 0%, #0f172a 55%, #0b1120 100%)" }}>
      {/* depth: faint grid + indigo/violet glows so the dark band isn't flat */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
      <div className="pointer-events-none absolute -top-24 left-1/4 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.22), transparent 70%)" }} />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18), transparent 70%)" }} />
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead dark eyebrow="Where you'll work" icon="grid" sub="GRC 101 puts you inside one of them, a customer-operations BPO, with worked examples from an EdTech platform holding student data. The rest are where the same skills take you.">
          Industries that hire <span className="text-indigo-400">GRC</span> talent
        </SectionHead>
        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {INDUSTRIES.map((i) => {
            const g = GLOW[i.tone];
            return (
              <div key={i.label} className={`group relative h-32 rounded-2xl overflow-hidden ${i.grc101 ? "ring-2 ring-emerald-400/80" : "ring-1 ring-white/10"} cursor-default shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-0.5`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                {/* dark gradient keeps the label legible over any photo */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />
                {/* tone tint emanating from the icon corner, brightening on hover */}
                <div className="absolute inset-0 opacity-35 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-60" style={{ background: `linear-gradient(150deg, ${g}, transparent 60%)` }} />
                {i.grc101 && (
                  <span className="absolute top-3 right-3 inline-flex items-center h-6 px-2 rounded-full bg-emerald-500 text-[10.5px] font-semibold text-white tracking-tight shadow-sm">In GRC 101</span>
                )}
                <div className="relative h-full p-4 flex flex-col justify-between">
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center ring-1 ring-white/25 text-white backdrop-blur-sm bg-white/10 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.5)]">
                    <Icon name={i.icon} size={18} />
                  </span>
                  <span className="text-[12.5px] font-semibold text-white tracking-tight leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" style={{ textWrap: "balance" }}>{i.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Program() {
  return (
    <section id="how" className="relative scroll-mt-20" style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="How it works" icon="sparkle" sub="A programme built around doing the work, not watching lectures.">
          Real work, real feedback, and <span className="text-indigo-600">a real role at the end</span>
        </SectionHead>
        <Stagger className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROGRAM.map((p, i) => (
            <StaggerItem key={p.title} className={`group relative rounded-2xl p-6 shadow-card transition-all duration-300 hover:-translate-y-1 ${p.goal ? "bg-amber-50 ring-1 ring-amber-300" : "bg-white ring-1 ring-slate-200/70 hover:ring-indigo-200/80"}`}>
              <span className={`absolute top-5 right-6 font-mono text-[13px] font-semibold tabular-nums transition-colors ${p.goal ? "text-amber-700/70" : "text-slate-300 group-hover:text-indigo-400"}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${p.goal ? "bg-amber-800 text-white" : `ring-1 ${SOFT_TONES[p.tone]}`}`}>
                <Icon name={p.icon} size={20} />
              </span>
              <h3 className={`mt-4 text-[16px] font-semibold tracking-tight ${p.goal ? "text-amber-950" : "text-slate-900"}`}>{p.title}</h3>
              <p className={`mt-2 text-[13px] leading-relaxed tracking-tight ${p.goal ? "text-amber-900" : "text-slate-500"}`} style={{ textWrap: "pretty" }}>{p.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section id="tracks" className="scroll-mt-20 bg-white">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="Career tracks" icon="rocket" sub="A progression from practitioner to leader. Start where you are and build a portfolio of checked work.">
          Choose your <span className="text-indigo-600">track</span>
        </SectionHead>
        <Stagger className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRACKS.map((t) => (
            <StaggerItem key={t.code} className="relative rounded-2xl overflow-hidden ring-1 ring-white/10 p-6 flex flex-col text-white transition-all duration-300 hover:-translate-y-1 hover:ring-indigo-400/30 hover:shadow-[0_24px_50px_-24px_rgba(79,70,229,0.6)]" style={{ background: "linear-gradient(160deg, #312e81 0%, #1e1b3a 60%, #0f172a 100%)" }}>
              <div className="pointer-events-none absolute -top-8 -right-6 w-40 h-40 rounded-full blur-2xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.5), transparent 70%)" }} />
              <div className="pointer-events-none absolute inset-0 opacity-[0.1]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
              <div className="relative flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] tracking-wide text-indigo-200 bg-white/10 ring-1 ring-white/15 rounded px-1.5 py-0.5">{t.title}</span>
                </div>
                <h3 className="mt-3 text-[26px] font-semibold tracking-tight">{t.code}</h3>
                <div className="text-[11.5px] text-indigo-200/90 tracking-tight mt-0.5">{t.years}</div>
                {t.prep && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 ring-1 ring-white/20 px-2.5 py-1.5 text-[12px] font-semibold tracking-tight text-white">
                    <Icon name="ribbon" size={13} className="shrink-0 text-indigo-200" /> {t.prep}
                  </div>
                )}
                <p className="mt-3 text-[13px] text-indigo-50/85 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{t.body}</p>
              </div>
              {t.price && (
                <div className="relative mt-6 pt-5 border-t border-white/10">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[34px] font-semibold tracking-[-0.03em] tabular-nums leading-none">{t.price}</span>
                    <span className="text-[13px] font-semibold text-indigo-200/80">USD</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-indigo-200/80 tracking-tight">
                    One-time payment · full track access
                  </p>
                  <div className="mt-4 flex gap-2.5 rounded-xl bg-amber-50 ring-1 ring-amber-300 px-3 py-2.5 text-[12.5px] font-semibold leading-snug tracking-tight text-amber-900">
                    <Shield size={18} />
                    <span>Includes a {PLACEMENT.toLowerCase()} internship placement at {PARTNER.site} when you complete the track</span>
                  </div>
                </div>
              )}
              {t.code === "GRC 101" ? (
                <div className="relative mt-5 grid grid-cols-2 gap-2">
                  <Link href={CTA_HREF} className="focus-ring inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[13px] font-semibold tracking-tight no-underline transition-colors">
                    Enrol now <Icon name="arrowRight" size={14} />
                  </Link>
                  <Link href={WAITLIST_MODE ? "/#internship" : `/tracks/${t.code.toLowerCase().replace(/\s+/g, "-")}`} className="focus-ring inline-flex items-center justify-center h-10 rounded-xl bg-white/10 ring-1 ring-white/20 hover:bg-white/15 text-white text-[13px] font-semibold tracking-tight no-underline transition-colors">
                    Know more
                  </Link>
                </div>
              ) : (
                <div className="relative mt-5 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/10 ring-1 ring-white/15 text-indigo-100/80 text-[13px] font-semibold tracking-tight">
                  Coming soon
                </div>
              )}
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Inception() {
  return (
    // Right under the hero (owner, 5 Nov 2026); a statement, with no page of its own to link to.
    <section className="bg-[#FAFAF7]">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-2 pb-8">
        <div className="rounded-2xl ring-1 ring-slate-200/80 bg-white p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5 md:gap-6">
          <div className="shrink-0 rounded-xl bg-white ring-1 ring-slate-200/70 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={INCEPTION_BADGE} alt="NVIDIA Inception Program" width={180} height={67} className="block w-[160px] md:w-[180px] h-auto" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[19px] md:text-[21px] font-semibold tracking-[-0.02em] text-slate-900">NVIDIA Inception Program Member</h2>
            <p className="mt-1.5 text-[13.5px] text-slate-500 leading-relaxed tracking-tight max-w-2xl" style={{ textWrap: "pretty" }}>
              grcmentor is a product of {PARENT_COMPANY}, a member of the NVIDIA Inception program, which supports the
              AI-assisted grading and feedback we are bringing to GRC learners.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function CtaFooter() {
  return (
    <>
      <section className="bg-white">
        <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-16">
          <div className="bg-brand-gradient relative overflow-hidden rounded-3xl text-white px-8 py-12 md:px-14 md:py-14 text-center">
            <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
            <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
            <div className="relative inline-flex items-center h-8 px-3.5 rounded-full bg-white/[0.14] ring-1 ring-white/25 text-[12.5px] font-semibold tracking-tight">GRC 101 + internship at {PARTNER.site}</div>
            <h2 className="relative mt-4 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-tight">Ready to build a GRC career?</h2>
            <p className="relative mt-3 text-[15px] text-indigo-100/90 tracking-tight max-w-xl mx-auto" style={{ textWrap: "pretty" }}>
              {WAITLIST_MODE
                ? `Twelve weeks of real work, then a GRC Intern role at ${PARTNER.name}. Onboarding runs in batches, so enrol now and we'll let you know when your place opens.`
                : `Twelve weeks of real work, then a GRC Intern role at ${PARTNER.name}. Your first task takes minutes to begin.`}
            </p>
            <Link href={CTA_HREF} className="focus-ring relative mt-7 inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-white text-indigo-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-50 transition-colors shadow-sm">
              {WAITLIST_MODE ? "Enrol now" : "Start GRC 101"} <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="site-zoom min-h-screen bg-[#FAFAF7]">
      <Nav />
      <Hero />
      <Internship />
      <ProgramPreview />
      <Inception />
      <Frameworks />
      <Industries />
      <Program />
      <Tracks />
      <section id="faq" className="scroll-mt-20 bg-[#F4F5F8] border-t border-slate-200/60">
        <div className="max-w-[760px] mx-auto px-6 py-20">
          <SectionHead eyebrow="FAQs" icon="info" sub="Everything you need to know before you start.">
            Frequently asked <span className="text-indigo-600">questions</span>
          </SectionHead>
          <Faq items={FAQS} />
        </div>
      </section>
      <CtaFooter />
    </div>
  );
}
