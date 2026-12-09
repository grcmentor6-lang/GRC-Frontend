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
const PROGRAM: { title: string; icon: IconName; tone: string; body: string }[] = [
  { title: "Real-world task experience", icon: "desk", tone: "indigo", body: "Join a Group GRC Office and work real tasks for Corvane Customer Solutions, a fictional call-centre operator in Manila: real files, inboxes, registers and policies, not slides." },
  { title: "A 12-week working rhythm", icon: "calendar", tone: "violet", body: "Pick your start date and your plan sets a due date for every task, week by week, like a real engagement." },
  { title: "Decisions with no clean answer", icon: "target", tone: "emerald", body: "Make 113 practitioner calls on access, privacy, risk and evidence — and see which option a professional would back, and why." },
  { title: "Feedback on every step", icon: "history", tone: "amber", body: "Each check tells you what you got right and what you missed, and every step is checked automatically against an answer key held on the server. No person grades your work." },
  { title: "Real, measurable impact", icon: "chart", tone: "rose", body: "Completed work compiles into a CV, credential badges and a verifiable certificate that proves capability." },
];

const TRACKS = [
  { code: "GRC 101", title: "Foundations", years: "GRC Analyst · 0–2 years", price: FOUNDATION_PRICE, prep: "Prepares you for ISO/IEC 27001 Lead Implementer", mentor: "3 one-to-one sessions with a human mentor", body: "Works an ISO/IEC 27001 management system end to end: scope, gap analysis, risk, controls, internal audit and certification readiness." },
  { code: "GRC 301", title: "Advanced", years: "GRC Specialist · 2–4 years", price: null, prep: null, mentor: null, body: "Leads risk assessments and assurance engagements across frameworks, manages third-party risk, and drives remediation to closure." },
  { code: "GRC 501", title: "Leadership", years: "GRC Leader · 5+ years", price: null, prep: null, mentor: null, body: "Sets GRC strategy, designs the operating model, and reports risk posture to the board and executive leadership." },
];

const FAQS: FaqEntry[] = [
  { q: "Who is the GRC mentorship programme for?", a: "Anyone starting or growing a career in governance, risk and compliance — students, career-changers and early-career analysts who want hands-on, job-ready experience." },
  { q: "Do I need prior experience?", a: "No. GRC 101 starts from the foundations and assumes no background; the advanced tracks build on the work you complete." },
  { q: "How does the programme actually work?", a: "You join the Group GRC Office of a simulated company and work on one engagement, ISO/IEC 27001 certification readiness at Corvane Customer Solutions in Manila, over 12 weeks and 25 tasks, with worked examples from a second organisation, Corlio. Each task is a short set of steps — check a file, make a decision, fill in a register, answer an inbox message — and every step gives you feedback. Everything is checked automatically against answer keys held on the server, and there is no human mentor review." },
  { q: "Will I talk to a real person?", a: "Yes. GRC 101 includes three one-to-one sessions with a human mentor: 30 minutes each on Microsoft Teams, one after week 4, one after week 8 and one after week 12. You book a time that suits you from your Dashboard and bring your doubts and questions. The mentor does not grade your work; that stays automated." },
  { q: "Which standards and frameworks will I learn?", a: "GRC 101 is built on ISO/IEC 27001:2022 alone, worked through every task of the engagement. Other standards and frameworks, such as SOC 2, GDPR, NIS2, PCI DSS and HIPAA, come in GRC 301 and GRC 501." },
  { q: "Will this help me get hired?", a: "Yes. Your completed work compiles into a CV, credential badges and a verifiable certificate, and the Career page shows how much of each typical entry-level GRC role your work already covers, with a live search for openings." },
  { q: "How long does each track take?", a: "GRC 101 runs on a 12-week plan that starts on the date you choose." },
];

// ============ SECTIONS ============
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        {/* faint grid texture for subtle depth */}
        <div className="absolute inset-0 opacity-[0.5]" style={{ backgroundImage: "linear-gradient(rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.035) 1px, transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 75%)" }} />
        <div className="absolute -top-24 left-1/3 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.18), transparent 70%)" }} />
        <div className="absolute top-10 right-10 w-[380px] h-[380px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.14), transparent 70%)" }} />
        <div className="absolute -bottom-10 left-10 w-[320px] h-[320px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(16,185,129,0.10), transparent 70%)" }} />
      </div>
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-14 md:pt-20 pb-12 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-14 items-center">
        <div>
        <div className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-white ring-1 ring-slate-200/70 text-[12px] font-medium text-slate-600 tracking-tight">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Hands-on GRC experience
        </div>
        <h1 className="mt-5 text-[40px] md:text-[56px] font-semibold tracking-[-0.035em] text-slate-900 leading-[1.04]" style={{ textWrap: "balance" }}>
          Become a job-ready <span className="text-indigo-600">GRC professional</span> through real work.
        </h1>
        <p className="mt-5 text-[16px] md:text-[17px] text-slate-500 leading-relaxed tracking-tight max-w-xl" style={{ textWrap: "pretty" }}>
          Work real tasks for a simulated call-centre operator in Manila — checked automatically against an answer key, aligned to the standards employers ask for, and mapped straight to the roles you want.
        </p>
        <div className="mt-7 flex items-center gap-3 flex-wrap">
          <Link href={CTA_HREF} className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-700 transition-colors shadow-[0_8px_24px_-8px_rgba(79,70,229,0.7)]">
            {WAITLIST_MODE ? "Enrol now" : "Start GRC 101"} <Icon name="arrowRight" size={15} />
          </Link>
          <a href="#tracks" className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white ring-1 ring-slate-200/70 text-slate-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-slate-50 transition-colors">
            Explore tracks
          </a>
        </div>
        {/* What GRC 101 leads to, where the counts used to sit (owner, 16 Nov 2026). The Lead Implementer topics are the
            desk's own LI-01 to LI-18 extension steps; the certificate itself is an exam body's, and the card says so. */}
        <div className="mt-9 max-w-xl rounded-2xl bg-white ring-1 ring-indigo-200 shadow-[0_18px_40px_-24px_rgba(79,70,229,0.55)] overflow-hidden">
          <div className="flex items-start gap-4 p-4 md:p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)]">
              <Icon name="ribbon" size={22} />
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-indigo-600">GRC 101 prepares you for</div>
              <div className="mt-0.5 text-[19px] md:text-[21px] font-semibold tracking-[-0.02em] text-slate-900 leading-snug">ISO/IEC 27001 Lead Implementer</div>
              <p className="mt-1.5 text-[13.5px] text-slate-600 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>
                Lead Implementer topics are worked inside the tasks: ISMS scope, risk assessment and treatment, the Statement of Applicability, internal audit and certification readiness.
              </p>
            </div>
          </div>
          <div className="border-t border-indigo-100 bg-indigo-50/60 px-4 md:px-5 py-2 text-[12px] text-slate-500 tracking-tight">
            Practice for the role and its exam. The certificate itself is awarded by an accredited exam body.
          </div>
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
    <section id="industries" className="relative overflow-hidden border-y border-white/5" style={{ background: "linear-gradient(180deg, #0b1120 0%, #0f172a 55%, #0b1120 100%)" }}>
      {/* depth: faint grid + indigo/violet glows so the dark band isn't flat */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
      <div className="pointer-events-none absolute -top-24 left-1/4 w-[460px] h-[460px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.22), transparent 70%)" }} />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18), transparent 70%)" }} />
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead dark eyebrow="Where you'll work" icon="grid" sub="GRC 101 puts you inside one of them — a customer-operations BPO — with worked examples from an EdTech platform holding student data. The rest are where the same skills take you.">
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
    <section id="program" className="relative" style={{ background: "linear-gradient(180deg, #ffffff, #f3f4fb)" }}>
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="How it works" icon="sparkle" sub="A programme built around doing the work — not watching lectures.">
          How <span className="text-indigo-600">GRC 101</span> works
        </SectionHead>
        <Stagger className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROGRAM.map((p, i) => (
            // The first card spans two columns, so five cards tile with no hole (2+1 / 1+1+1, or 2 / 2+2 on md).
            <StaggerItem key={p.title} className={`group relative bg-white rounded-2xl ring-1 ring-slate-200/70 p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:ring-indigo-200/80 ${i === 0 ? "md:col-span-2" : ""}`}>
              <span className="absolute top-5 right-6 font-mono text-[13px] font-semibold tabular-nums text-slate-300 transition-colors group-hover:text-indigo-400">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={`w-11 h-11 rounded-xl flex items-center justify-center ring-1 transition-transform duration-300 group-hover:scale-105 ${SOFT_TONES[p.tone]}`}>
                <Icon name={p.icon} size={20} />
              </span>
              <h3 className="mt-4 text-[16px] font-semibold tracking-tight text-slate-900">{p.title}</h3>
              <p className="mt-2 text-[13px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{p.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

// The three calls with a human mentor (owner, 9 Dec 2026), as their own band: the one place a person is part of
// GRC 101. They are for doubts; nothing here may say the mentor grades or reviews work (lib/no-mentor-review.test.ts).
const MENTOR_SESSIONS: [string, string, string][] = [
  ["Week 4", "Your first month", "Bring what did not click in the early tasks and get it explained by someone who does this work."],
  ["Week 8", "The hard calls", "Talk through the decisions you found difficult and how a practitioner would reason about them."],
  ["Week 12", "The finish", "Questions on your whole engagement, and where to take it next in your career."],
];

function Mentor() {
  return (
    <section id="mentor" className="scroll-mt-20 bg-[#f3f4fb]">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pb-20">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-14 items-center rounded-3xl bg-white ring-1 ring-slate-200/70 shadow-card px-7 py-10 md:px-12 md:py-12">
          <div>
            <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-emerald-50 ring-1 ring-emerald-200 text-[12px] font-semibold tracking-tight text-emerald-700">
              <Icon name="chat" size={13} /> Included in GRC 101
            </div>
            <h2 className="mt-4 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1] text-slate-900" style={{ textWrap: "balance" }}>
              Three one-to-one sessions with a <span className="text-emerald-600">human mentor</span>
            </h2>
            <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed tracking-tight text-slate-500" style={{ textWrap: "pretty" }}>
              The work is checked automatically, but you are not left alone with it. Every four weeks you sit down with a GRC mentor, face to face on a call, to clear your doubts and deepen your understanding.
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-3 max-w-md">
              {[["3", "sessions"], ["30", "minutes each"], ["1:1", "on Microsoft Teams"]].map(([big, small]) => (
                <div key={small} className="rounded-xl bg-slate-50 ring-1 ring-slate-200/70 px-3 py-3">
                  <dt className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 tabular-nums leading-none">{big}</dt>
                  <dd className="mt-1.5 text-[11.5px] text-slate-500 tracking-tight leading-snug">{small}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[12.5px] text-slate-500 tracking-tight">You pick a time that suits you. The invitation and the Teams link arrive by email.</p>
          </div>
          <ol className="relative space-y-3">
            {MENTOR_SESSIONS.map(([week, title, body], i) => (
              <li key={week} className="flex gap-4 rounded-2xl bg-slate-50/70 ring-1 ring-slate-200/70 p-4 md:p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white text-[15px] font-semibold tabular-nums">{i + 1}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h3 className="text-[15.5px] font-semibold tracking-tight text-slate-900">{title}</h3>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-700">After {week}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section id="tracks" className="bg-white">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="Career tracks" icon="rocket" sub="A progression from practitioner to leader — start where you are and build a portfolio of checked work.">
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
                {t.mentor && (
                  <div className="mt-2 flex w-fit items-center gap-1.5 rounded-lg bg-emerald-400/15 ring-1 ring-emerald-300/40 px-2.5 py-1.5 text-[12px] font-semibold tracking-tight text-emerald-100">
                    <Icon name="chat" size={13} className="shrink-0 text-emerald-300" /> {t.mentor}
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
                </div>
              )}
              {t.code === "GRC 101" ? (
                <Link href={`/tracks/${t.code.toLowerCase().replace(/\s+/g, "-")}`} className="focus-ring relative mt-5 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[13px] font-semibold tracking-tight no-underline transition-colors">
                  Know more <Icon name="arrowRight" size={14} />
                </Link>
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

// The university partnership is its own page (/universities), not a header tab. These two are how a visitor finds it:
// a ribbon above the nav, and a band between the tracks and the FAQ.
function UniversityRibbon() {
  return (
    <Link href="/universities" className="group block bg-[#1e1b3a] text-white no-underline">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 min-h-10 py-2 flex items-center justify-center gap-2.5 text-[13px] tracking-tight">
        <span className="shrink-0 rounded bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-emerald-950">Universities</span>
        <span className="text-indigo-100"><span className="font-semibold text-white">Bring GRC 101 to your campus.</span><span className="hidden sm:inline"> A 12-week cohort for your students, at no cost to the university.</span></span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-300 group-hover:text-emerald-200">
          <span className="hidden md:inline">See the partnership</span> <Icon name="arrowRight" size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function Universities() {
  const points: [string, string][] = [
    ["12 weeks", "A cohort planned around your academic calendar"],
    ["No cost", "To the university. Your faculty teach nothing"],
    ["Internship route", "Students can be considered at GRC Department"],
  ];
  return (
    <section id="universities" className="scroll-mt-20 bg-white">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl text-white ring-1 ring-white/10" style={{ background: "linear-gradient(135deg, #0b1120 0%, #1e1b4b 55%, #312e81 100%)" }}>
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
          <div className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)" }} />
          <div className="relative grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center px-7 py-10 md:px-12 md:py-12">
            <div>
              <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-emerald-400/15 ring-1 ring-emerald-400/40 text-[12px] font-semibold tracking-tight text-emerald-200">
                <Icon name="book" size={13} /> For universities
              </div>
              <h2 className="mt-4 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1]" style={{ textWrap: "balance" }}>
                Bring GRC 101 to your campus. <span className="text-emerald-300">Your university facilitates, we deliver.</span>
              </h2>
              <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed tracking-tight text-indigo-100/90" style={{ textWrap: "pretty" }}>
                A partnership that gives your students 12 weeks of checked, real-world GRC work alongside your curriculum, with a defined route to internships at GRC Department.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/universities" className="focus-ring inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-white text-indigo-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-50 active:scale-[0.98] transition-[background-color,transform] shadow-sm">
                  See the university partnership <Icon name="arrowRight" size={15} />
                </Link>
                <Link href="/waitlist?audience=university" className="focus-ring inline-flex items-center h-12 px-5 rounded-xl bg-white/10 ring-1 ring-white/25 text-white text-[14px] font-semibold tracking-tight no-underline hover:bg-white/15 transition-colors">
                  Request a proposal
                </Link>
              </div>
            </div>
            <div className="rounded-2xl bg-white/[0.05] ring-1 ring-white/10 divide-y divide-white/10">
              {points.map(([big, line]) => (
                <div key={big} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-[150px] shrink-0 whitespace-nowrap text-[19px] font-semibold tracking-[-0.02em] text-white">{big}</span>
                  <span className="text-[13.5px] leading-snug tracking-tight text-indigo-100/85">{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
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
            <h2 className="relative text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-tight">Ready to build a GRC career?</h2>
            <p className="relative mt-3 text-[15px] text-indigo-100/90 tracking-tight max-w-xl mx-auto" style={{ textWrap: "pretty" }}>
              {WAITLIST_MODE
                ? "We're onboarding in batches. Enrol now and we'll let you know the moment your place opens."
                : "Start GRC 101 today — your first task takes minutes to begin."}
            </p>
            <Link href={CTA_HREF} className="focus-ring relative mt-7 inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-white text-indigo-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-50 transition-colors shadow-sm">
              {WAITLIST_MODE ? "Enrol now" : "Get started free"} <Icon name="arrowRight" size={15} />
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
      <UniversityRibbon />
      <Nav />
      <Hero />
      <Inception />
      <Frameworks />
      <Industries />
      <Program />
      <Mentor />
      <Tracks />
      <Universities />
      <section id="faq" className="bg-[#F4F5F8] border-t border-slate-200/60">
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
