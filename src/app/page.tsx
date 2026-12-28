import { Fragment } from "react";
import Link from "next/link";
import { MentorBand } from "@/components/landing/mentor-band";
import { Icon, type IconName } from "@/components/ui/icon";
import { Faq, type FaqEntry } from "@/components/landing/faq";
import { DeskDemo } from "@/components/landing/desk-demo";
import { display } from "@/components/landing/display-font";
import { HeroCard, HeroField } from "@/components/landing/hero-card";
import { LandingNav } from "@/components/landing/landing-nav";
import css from "@/components/landing/landing.module.css";
import own from "@/components/landing/sections.module.css";
import { StepStory } from "@/components/landing/step-story";
import { TaskFlow } from "@/components/landing/task-flow";
import { FaqDeck } from "@/components/landing/faq-deck";
import { FLOW, TOTAL_STEPS, TOTAL_TASKS, WEEK_STEPS, WEEK_THEMES } from "@/components/landing/landing-data";
import { MethodMedal } from "@/components/badges/method-medal";
import { BADGES, CAPSTONE } from "@/lib/desk/badges";
import { CTA_HREF, SiteFooter } from "@/components/landing/chrome";
import { GLOW } from "@/lib/tones";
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
  { title: "Real-world task experience", icon: "desk", tone: "indigo", body: "Join a Group GRC Office and work real tasks for a simulated BPO that runs call centres from Manila: real files, inboxes, registers and policies, not slides." },
  { title: "A 12-week working rhythm", icon: "calendar", tone: "violet", body: "Pick your start date and your plan sets a due date for every task, week by week, like a real engagement." },
  { title: "Decisions with no clean answer", icon: "target", tone: "emerald", body: "Make 113 practitioner calls on access, privacy, risk and evidence, and see which option a professional would back, and why." },
  { title: "Feedback on every step", icon: "history", tone: "amber", body: "Each check tells you what you got right and what you missed, and every step is checked automatically against an answer key held on the server. No person grades your work." },
  { title: "Real, measurable impact", icon: "chart", tone: "rose", body: "Completed work compiles into a CV, credential badges and a verifiable certificate that proves capability." },
];

const TRACKS = [
  { code: "GRC 101", title: "Foundations", years: "GRC Analyst, 0 to 2 years", price: FOUNDATION_PRICE, prep: "Prepares you for ISO/IEC 27001 Lead Implementer", mentor: "3 one-to-one sessions with a human mentor", body: "Works an ISO/IEC 27001 management system end to end: scope, gap analysis, risk, controls, internal audit and certification readiness." },
  { code: "GRC 301", title: "Advanced", years: "GRC Specialist, 2 to 4 years", price: null, prep: null, mentor: null, body: "Leads risk assessments and assurance engagements across frameworks, manages third-party risk, and drives remediation to closure." },
  { code: "GRC 501", title: "Leadership", years: "GRC Leader, 5+ years", price: null, prep: null, mentor: null, body: "Sets GRC strategy, designs the operating model, and reports risk posture to the board and executive leadership." },
];

const FAQS: FaqEntry[] = [
  { q: "Who is the GRC mentorship programme for?", a: "Anyone starting or growing a career in governance, risk and compliance: students, career-changers and early-career analysts who want hands-on, job-ready experience." },
  { q: "Do I need prior experience?", a: "No. GRC 101 starts from the foundations and assumes no background; the advanced tracks build on the work you complete." },
  { q: "How does the programme actually work?", a: "You join the Group GRC Office of a simulated BPO in Manila and work on one engagement, ISO/IEC 27001 certification readiness, over 12 weeks and 25 tasks, with worked examples from a second organisation, an EdTech company. Each task is a short set of steps (check a file, make a decision, fill in a register, answer an inbox message) and every step gives you feedback. Everything is checked automatically against answer keys held on the server, and there is no human mentor review." },
  { q: "Will I talk to a real person?", a: "Yes. GRC 101 includes three one-to-one sessions with a human mentor: 30 minutes each on Microsoft Teams, one after week 4, one after week 8 and one after week 12. You book a time that suits you from your Dashboard and bring your doubts and questions. The mentor does not grade your work; that stays automated." },
  { q: "Which standards and frameworks will I learn?", a: "GRC 101 is built on ISO/IEC 27001:2022 alone, worked through every task of the engagement. Other standards and frameworks, such as SOC 2, GDPR, NIS2, PCI DSS and HIPAA, come in GRC 301 and GRC 501." },
  { q: "Will this help me get hired?", a: "Yes. Your completed work compiles into a CV, credential badges and a verifiable certificate, and the Career page shows how much of each typical entry-level GRC role your work already covers, with a live search for openings." },
  { q: "How long does each track take?", a: "GRC 101 runs on a 12-week plan that starts on the date you choose." },
];

// ============ SECTIONS ============
const WRAP = "mx-auto w-full max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] px-6";
const HEADLINE = "Become a job-ready GRC professional through real work.";
/** An item's place in the hero's opening sequence, read by the CSS as its delay. */
const at = (i: number) => ({ "--i": i }) as React.CSSProperties;

// The hero (docs/site-redesign/PLAN.md): deep indigo, in depth. One readable control stands in front of a field of control
// cards (WebGL on a desktop with a mouse; two still cards otherwise). The words are the page's own, unchanged.
function Hero() {
  return (
    <section className={`${css.hero} flex flex-col`}>
      <HeroField />
      <div aria-hidden className={css.heroShade} />
      <div className={`${WRAP} relative grid flex-1 gap-12 pb-10 pt-12 md:pt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,450px)] lg:items-center lg:gap-14 lg:pb-8 lg:pt-10`}>
        <div>
          <h1 className={`${css.display} text-[clamp(36px,3.7vw,54px)] font-bold leading-[1.04] tracking-[-0.03em] text-white`} style={{ textWrap: "balance" }}>
            {HEADLINE.split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className={css.word} style={at(i)}>{w}</span></Fragment>)}
          </h1>
          <p style={{ textWrap: "pretty", ...at(9) }} className={`${css.word} mt-7 !block max-w-[54ch] text-[17px] leading-[1.6] text-[#c7c5ee] md:text-[18px]`}>
            Gain practical GRC experience from anywhere in the world by working real tasks for simulated organisations, each checked automatically against an answer key. Learn with the support of human and AI mentors, and develop skills aligned to industry standards and mapped to the roles you are aiming for.
          </p>
          <div style={at(11)} className={`${css.word} mt-9 !flex flex-wrap items-center gap-3`}>
            <Link href={CTA_HREF} className={css.cta}>{WAITLIST_MODE ? "Enrol now" : "Start GRC 101"}</Link>
            <Link href="/#tracks" className={css.ghost}>Explore tracks</Link>
          </div>
        </div>
        <div className="lg:pr-4"><HeroCard /></div>
      </div>
      {/* What GRC 101 leads to (owner, 16 Nov 2026), under the control, on the right: the bottom-left corner is where
          the cookie notice opens. The certificate itself is an exam body's, and the line says so. */}
      <div className={`${WRAP} relative grid pb-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,450px)] lg:gap-14`}>
        <div className="grid gap-y-2 border-t border-[#2f2b66] pt-5 text-[14px] leading-[1.6] text-[#bdbbe6] lg:col-start-2">
          <p><span className="font-medium text-white">GRC 101 prepares you for ISO/IEC 27001 Lead Implementer.</span> Its topics are worked inside the tasks: ISMS scope, risk assessment and treatment, the Statement of Applicability, internal audit and certification readiness.</p>
          <p>Practice for the role and its exam. The certificate itself is awarded by an accredited exam body.</p>
        </div>
      </div>
    </section>
  );
}

/** A section's heading and lead. Hinged at its foot, it stands up as it is reached (landing.module.css, depth on scroll). */
function Head({ children, sub, dark = false, center = false }: { children: React.ReactNode; sub?: string; dark?: boolean; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-[68ch] text-center" : "max-w-[68ch]"}>
      <h2 className={`${css.display} ${css.stand} m-0 text-[30px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[40px] ${dark ? "text-white" : "text-slate-900"}`} style={{ textWrap: "balance" }}>{children}</h2>
      {sub && <p className={`${css.stand} m-0 mt-4 text-[17px] leading-[1.6] ${dark ? "text-[#bdbbe6]" : "text-slate-600"}`} style={{ textWrap: "pretty" }}>{sub}</p>}
    </div>
  );
}
const PAD = "py-14 md:py-20";
const num = "font-mono font-medium tabular-nums text-white";

/** The desk's own toolbar, as the Working Desk and its animation draw it. */
const TOOLBAR: [IconName, string][] = [["home", "Home"], ["paperclip", "Evidence"], ["layers", "Frameworks"], ["checkSquare", "Testing"], ["file", "Policies"], ["book", "Learn"], ["inbox", "Inbox"], ["help", "Help"]];

// The Working Desk: a board of real desk pieces. On a desktop the whole board lies back as you reach it and settles
// flat (CSS view timeline). The largest piece is the desk's own animation of task F1.1, as it has always been drawn.
function DeskBoard() {
  return (
    <section id="desk" className={`${css.band} scroll-mt-20`}>
      <div className={`${WRAP} relative ${PAD}`}>
        <Head dark sub="Every task is worked on the Working Desk: a task sheet, the organisation's own files, a toolbar of sources and an inbox. Task F1.1, the first task, plays below the way a new mentee meets it.">Where the work happens</Head>
        <div className={`${css.table} mt-10 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]`}>
          <div className="lg:row-span-3"><DeskDemo /></div>

          <div className={`${css.card} p-5`}>
            <p className="m-0 text-[13px] text-[#aeabdf]">A task sheet</p>
            <p className="m-0 mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="rounded-md border border-[#4a45a8] bg-[#171540] px-2 py-1 font-mono text-[13px] font-medium text-white">{FLOW.task}</span>
              <span className="text-[16px] font-semibold text-white">Risk method, asset inventory and classification</span>
            </p>
            <ol aria-label={`The first eight steps of ${FLOW.task}`} className="m-0 mt-4 grid list-none gap-0 p-0 text-[13px]">
              {FLOW.work.slice(0, 5).map(([n, kind, title]) => (
                <li key={n} className="grid grid-cols-[22px_minmax(0,1fr)_auto] items-baseline gap-x-3 border-t border-[#37338a] py-2">
                  <span className="font-mono tabular-nums text-[#aeabdf]">{n}</span>
                  <span className="truncate text-[#e8e7fb]">{title}</span>
                  <span className="font-mono text-[12px] text-[#c7d2fe]">{kind}</span>
                </li>
              ))}
            </ol>
            <p className="m-0 mt-3 border-t border-[#37338a] pt-3 text-[13px] text-[#aeabdf]">{FLOW.steps} steps in this task. One row open at a time, in order.</p>
          </div>

          <div className={`${css.card} p-5`}>
            <p className="m-0 text-[13px] text-[#aeabdf]">The toolbar: where each step reads from</p>
            <ul className="m-0 mt-3 grid list-none grid-cols-4 gap-2 p-0">
              {TOOLBAR.map(([icon, label]) => (
                <li key={label} className="flex flex-col items-center gap-1.5 rounded-md border border-[#37338a] bg-[#171540] px-1 py-2.5 text-[12px] text-[#e8e7fb]">
                  <Icon name={icon} size={18} className="text-[#c7d2fe]" />{label}
                </li>
              ))}
            </ul>
          </div>

          <div className={`${css.card} p-5`}>
            <p className="m-0 text-[13px] text-[#aeabdf]">The programme, in the desk&apos;s own figures</p>
            <dl className="m-0 mt-3 grid grid-cols-3 gap-x-4 gap-y-4">
              {([[TOTAL_TASKS, "tasks"], [TOTAL_STEPS, "steps"], [WEEK_STEPS.length, "weeks"]] as const).map(([v, l]) => (
                <div key={l} className="flex flex-col-reverse">
                  <dt className="mt-1 text-[13px] text-[#aeabdf]">{l}</dt>
                  <dd className={`m-0 text-[28px] leading-none tracking-[-0.03em] ${num}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function Frameworks() {
  // GRC 101 is ISO/IEC 27001 only; the others come in GRC 301 and 501.
  const items = ["ISO/IEC 27001 (GRC 101)", "More standards in GRC 301 / 501"];
  return (
    <div className={`${css.rise} flex flex-wrap items-center gap-x-5 gap-y-3`}>
      <p className="m-0 flex items-center gap-2 text-[15px] font-medium text-slate-700"><Icon name="shield" size={16} className="text-emerald-600" /> Aligned with industry standards</p>
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {items.map((f) => (
          <li key={f} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-[14px] font-medium text-slate-700">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Inception() {
  return (
    // Right under the desk (owner, 5 Nov 2026: near the top); a statement, with no page of its own to link to.
    <div className={`${css.rise} flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5 md:flex-row md:items-center md:gap-6 md:p-6`}>
      <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={INCEPTION_BADGE} alt="NVIDIA Inception Program" width={180} height={67} className="block h-auto w-[160px] md:w-[180px]" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="m-0 text-[20px] font-semibold tracking-[-0.02em] text-slate-900 md:text-[22px]">NVIDIA Inception Program Member</h2>
        <p className="m-0 mt-1.5 max-w-[72ch] text-[15px] leading-[1.6] text-slate-600" style={{ textWrap: "pretty" }}>
          grcmentor is a product of {PARENT_COMPANY}, a member of the NVIDIA Inception program, which supports the
          AI-assisted grading and feedback we are bringing to GRC learners.
        </p>
      </div>
    </div>
  );
}

function Industries() {
  return (
    <section id="industries" className={`${css.band} scroll-mt-20 overflow-hidden`}>
      <div className={`${WRAP} relative ${PAD}`}>
        <Head dark sub="GRC 101 puts you inside one of them, a customer-operations BPO, with worked examples from an EdTech platform holding student data. The rest are where the same skills take you.">Industries that hire GRC talent</Head>
        <ul className={`${css.rise} m-0 mt-10 grid list-none grid-cols-2 gap-3.5 p-0 md:grid-cols-3 lg:grid-cols-4`}>
          {INDUSTRIES.map((i) => {
            const g = GLOW[i.tone];
            return (
              <li key={i.label} className={`relative h-32 overflow-hidden rounded-xl ${i.grc101 ? "ring-2 ring-emerald-400/80" : "ring-1 ring-white/10"} shadow-[0_18px_30px_-18px_rgba(12,10,40,0.8)]`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                {/* an indigo wash keeps the label legible over any photo */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141238]/95 via-[#141238]/50 to-[#141238]/15" />
                <div className="absolute inset-0 opacity-35 mix-blend-soft-light" style={{ background: `linear-gradient(150deg, ${g}, transparent 60%)` }} />
                {i.grc101 && <span className="absolute right-3 top-3 inline-flex h-6 items-center rounded-md bg-emerald-600 px-2 text-[12px] font-semibold text-white">In GRC 101</span>}
                <div className="relative flex h-full flex-col justify-between p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/25"><Icon name={i.icon} size={18} /></span>
                  <span className="text-[14px] font-semibold leading-tight text-white" style={{ textWrap: "balance" }}>{i.label}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// How GRC 101 works. On a desktop with motion allowed the five points are read beside eight sheets that turn over
// (task-flow.tsx); everywhere else they are the plain list below.
function Program() {
  const points = PROGRAM.map((p) => [p.title, p.body] as [string, string]);
  return (
    <section id="program" className="scroll-mt-20 bg-[#FAFAF7]">
      <div className={`${WRAP} ${PAD}`}>
        <Head sub="A programme built around doing the work, not watching lectures.">How GRC 101 works</Head>
        <TaskFlow points={points}>
          <ol className="m-0 mt-8 grid list-none gap-x-10 gap-y-0 p-0 md:grid-cols-2">
            {PROGRAM.map((p, i) => (
              <li key={p.title} className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 border-t border-slate-200 py-5">
                <span aria-hidden className="font-mono text-[22px] font-medium leading-none text-indigo-600">{i + 1}</span>
                <span>
                  <h3 className="m-0 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">{p.title}</h3>
                  <p className="m-0 mt-1.5 text-[15px] leading-[1.6] text-slate-600" style={{ textWrap: "pretty" }}>{p.body}</p>
                </span>
              </li>
            ))}
          </ol>
        </TaskFlow>
      </div>
    </section>
  );
}

// The 12 weeks as solid blocks, each as tall as its week's steps (landing-data.ts) and a link to the track page. The
// same weeks are listed in words under them.
function Weeks() {
  return (
    <section className="bg-white">
      <div className={`${WRAP} pt-14 md:pt-20`}>
        <Head sub={`${TOTAL_TASKS} tasks and ${TOTAL_STEPS} steps. Each block is a week, as tall as the steps that week holds.`}>Twelve weeks, one engagement</Head>
        <div className={`${css.city} mt-8`}>
          <div className={css.blocks}>
            <span aria-hidden className={css.ground} />
            {WEEK_STEPS.map((steps, w) => (
              <Link key={w} href="/tracks/grc-101" aria-label={`Week ${w + 1}: ${WEEK_THEMES[w]}. ${steps} steps.`} title={`Week ${w + 1}: ${steps} steps`} className={`${css.block} ${w < 2 ? css.blockA : css.blockB}`} style={{ "--s": steps, "--i": w } as React.CSSProperties}>
                <i /><i /><i /><b>{w + 1}</b>
              </Link>
            ))}
          </div>
        </div>
        <ol className="m-0 mt-8 grid list-none gap-x-10 p-0 text-[14px] leading-[1.5] text-slate-600 md:grid-cols-2">
          {WEEK_THEMES.map((th, w) => (
            <li key={th} className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-baseline gap-x-3 border-t border-slate-100 py-2">
              <span className="font-mono tabular-nums text-slate-500">W{w + 1}</span>
              <span className="text-slate-700">{th}</span>
              <span className="font-mono text-[13px] tabular-nums text-slate-500">{WEEK_STEPS[w]} steps</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section id="tracks" className="scroll-mt-20 bg-white">
      <div className={`${WRAP} ${PAD}`}>
        <Head sub="A progression from practitioner to leader. Start where you are and build a portfolio of checked work.">Choose your track</Head>
        <ul className={`${css.rise} m-0 mt-10 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3`}>
          {TRACKS.map((t) => (
            <li key={t.code} className="stage relative flex flex-col overflow-hidden rounded-xl p-6">
              <div aria-hidden className="stage-grid pointer-events-none absolute inset-0" />
              <div className="relative flex-1">
                <span className="rounded-md border border-[var(--stage-edge)] bg-[var(--stage-well)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--stage-dim)]">{t.title}</span>
                <h3 className={`${css.display} m-0 mt-3 text-[28px] font-semibold tracking-[-0.02em] text-white`}>{t.code}</h3>
                <p className="m-0 mt-0.5 text-[13px] text-[var(--stage-muted)]">{t.years}</p>
                {t.prep && <p className="m-0 mt-3 flex w-fit items-center gap-1.5 rounded-md border border-[var(--stage-edge)] bg-[var(--stage-raise)] px-2.5 py-1.5 text-[13px] font-medium text-white"><Icon name="ribbon" size={14} className="shrink-0 text-[#c7d2fe]" /> {t.prep}</p>}
                {t.mentor && <p className="m-0 mt-2 flex w-fit items-center gap-1.5 rounded-md border border-emerald-300/40 bg-emerald-400/15 px-2.5 py-1.5 text-[13px] font-medium text-emerald-100"><Icon name="chat" size={14} className="shrink-0 text-emerald-300" /> {t.mentor}</p>}
                <p className="m-0 mt-3 text-[15px] leading-[1.6] text-[var(--stage-dim)]" style={{ textWrap: "pretty" }}>{t.body}</p>
              </div>
              {t.price && (
                <div className="relative mt-6 border-t border-[var(--stage-hair)] pt-5">
                  <p className="m-0 flex items-baseline gap-1.5">
                    <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-white">{t.price}</span>
                    <span className="text-[13px] font-medium text-[var(--stage-muted)]">USD</span>
                  </p>
                  <p className="m-0 mt-1.5 text-[13px] text-[var(--stage-muted)]">One-time payment, full track access</p>
                </div>
              )}
              {t.code === "GRC 101" ? (
                <Link href={`/tracks/${t.code.toLowerCase().replace(/\s+/g, "-")}`} className={`${css.cta} relative mt-5 !h-11 !text-[15px]`}>Know more</Link>
              ) : (
                <p className="relative m-0 mt-5 flex h-11 items-center justify-center rounded-md border border-[var(--stage-edge)] bg-[var(--stage-raise)] text-[15px] font-medium text-[var(--stage-dim)]">Coming soon</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// The record: what a finished learner holds. Its own deep stage. The certificate and the CV are pictures of the app's
// own sheets with sample data ("Mentee"); the badges are the app's own medals, unearned on the face and in their earned
// colour on the back. Every sentence is one the Features page already makes.
function Record() {
  return (
    <section id="record" className={`${own.vault} scroll-mt-20`}>
      <div className={`${WRAP} relative ${PAD}`}>
        <Head dark sub={`Finish all ${TOTAL_TASKS} tasks and the exams and your work stands as a record an employer can check.`}>A record of the work you did</Head>
        <div className="mt-8 grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className={own.pedestal}>
            <div className={own.diploma}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/features/certificate.webp" width={1586} height={1309} loading="lazy" alt="A grcmentor Certificate of Completion made out to a sample name, Mentee: 25 of 25 tasks, an average score, both exam results, a credential ID and a QR code." />
              <span aria-hidden className={own.sheen} />
            </div>
          </div>
          <div>
            <h3 className={`${css.display} m-0 text-[24px] font-semibold tracking-[-0.02em] text-white`}>A certificate anyone can verify</h3>
            <p className="m-0 mt-3 text-[16px] leading-[1.6] text-[#c7c5ee]" style={{ textWrap: "pretty" }}>It carries your scores, a credential ID and a QR code that opens a verification page. It is valid for three years from the issue date.</p>
            <p className="m-0 mt-4 border-t border-[#37338a] pt-4 text-[14px] leading-[1.6] text-[#aeabdf]">A grcmentor training credential, not an ISO/IEC 27001 certification, and not issued or endorsed by ISO, IEC or any accreditation body.</p>
          </div>
        </div>

        <div className={`${own.case} ${css.rise} mt-12`}>
          <h3 className={`${css.display} m-0 text-[22px] font-semibold tracking-[-0.02em] text-white`}>Nine method badges and a capstone</h3>
          <p className="m-0 mt-2 max-w-[72ch] text-[15px] leading-[1.6] text-[#c7c5ee]">Scores earn the badges. Nothing is awarded by hand. They are shown here unearned: point at one to see it earned.</p>
          <ul className={`${own.coins} m-0 mt-7 list-none p-0`}>
            {[...BADGES, CAPSTONE].map((b) => (
              <li key={b.code}>
                <div className={own.coin}><div className={own.coinTurn}><span><MethodMedal badge={b} state="not-started" size={80} /></span><span aria-hidden><MethodMedal badge={b} state="earned" size={80} /></span></div></div>
                <p className="m-0 mt-3 text-[15px] font-semibold leading-[1.3] text-white">{b.name}</p>
                <p className="m-0 mt-1 font-mono text-[12px] tabular-nums text-[#aeabdf]">{b.code === CAPSTONE.code ? `all ${BADGES.length} badges` : `${b.earn.length} task${b.earn.length === 1 ? "" : "s"}`}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <h3 className={`${css.display} m-0 text-[24px] font-semibold tracking-[-0.02em] text-white`}>A CV that builds itself</h3>
            <p className="m-0 mt-3 text-[16px] leading-[1.6] text-[#c7c5ee]" style={{ textWrap: "pretty" }}>Your CV updates itself from the work you hand in, and the Career page shows which entry-level GRC roles that work already backs, with a search for live openings.</p>
            <p className="m-0 mt-4 border-t border-[#37338a] pt-4 text-[14px] leading-[1.6] text-[#aeabdf]">The roles are profiles, not vacancies. The engagements are simulated, and the CV says so.</p>
          </div>
          <div className="lg:pr-5">
            <div className={own.paper}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/features/cv.webp" width={1536} height={1198} loading="lazy" alt="The My CV page for a sample name, Mentee: a professional summary, knowledge areas and method badge progress, marked auto-synced from your work." />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// The university partnership is its own page (/universities), linked from the header. These two also lead to it:
// a ribbon above the nav, and a band between the record and the questions.
function UniversityRibbon() {
  return (
    <Link href="/universities" className="group block bg-[#100e2b] text-white no-underline">
      <div className={`${WRAP} flex min-h-10 items-center justify-center gap-2.5 py-2 text-[13px]`}>
        <span className="shrink-0 rounded bg-emerald-400 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-950">Universities</span>
        <span className="text-indigo-100"><span className="font-semibold text-white">Bring GRC 101 to your campus.</span><span className="hidden sm:inline"> A 12-week cohort for your students, at no cost to the university.</span></span>
        <span className="hidden shrink-0 font-semibold text-emerald-300 group-hover:text-emerald-200 md:inline">See the partnership</span>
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
      <div className={`${WRAP} ${PAD}`}>
        <div className={`${css.rise} stage relative overflow-hidden rounded-2xl`}>
          <div aria-hidden className="stage-grid pointer-events-none absolute inset-0" />
          <div className="relative grid items-center gap-10 px-7 py-10 md:px-12 md:py-12 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <p className="m-0 inline-flex h-7 items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-400/15 px-3 text-[13px] font-medium text-emerald-200"><Icon name="book" size={14} /> For universities</p>
              <h2 className={`${css.display} m-0 mt-4 text-[28px] font-semibold leading-[1.1] tracking-[-0.02em] text-white md:text-[36px]`} style={{ textWrap: "balance" }}>
                Bring GRC 101 to your campus. Your university facilitates, we deliver.
              </h2>
              <p className="m-0 mt-3.5 max-w-[60ch] text-[16px] leading-[1.6] text-[var(--stage-dim)]" style={{ textWrap: "pretty" }}>
                A partnership that gives your students 12 weeks of checked, real-world GRC work alongside your curriculum, with a defined route to internships at GRC Department.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/universities" className={css.cta}>See the university partnership</Link>
                <Link href="/waitlist?audience=university" className={css.ghost}>Request a proposal</Link>
              </div>
            </div>
            <dl className="m-0 divide-y divide-[var(--stage-hair)] rounded-xl border border-[var(--stage-edge)] bg-[var(--stage-raise)]">
              {points.map(([big, line]) => (
                <div key={big} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                  <dt className="w-[160px] shrink-0 whitespace-nowrap text-[19px] font-semibold tracking-[-0.02em] text-white">{big}</dt>
                  <dd className="m-0 text-[15px] leading-snug text-[var(--stage-dim)]">{line}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

// The close: the hero's field comes back, and one card rises out of it and turns to face the reader.
function Closing() {
  return (
    <>
      <section className={css.closing}>
        <HeroField mode="close" />
        <div aria-hidden className={css.heroShade} />
        <div className={`${WRAP} relative py-20 md:py-28`}>
          <h2 className={`${css.display} ${css.stand} m-0 max-w-[16ch] text-[34px] font-bold leading-[1.02] tracking-[-0.03em] text-white md:text-[52px]`} style={{ textWrap: "balance" }}>Ready to build a GRC career?</h2>
          <p className={`${css.stand} m-0 mt-5 max-w-[46ch] text-[18px] leading-[1.6] text-[#c7c5ee]`} style={{ textWrap: "pretty" }}>
            {WAITLIST_MODE
              ? "We're onboarding in batches. Enrol now and we'll let you know the moment your place opens."
              : "Start GRC 101 today. Your first task takes minutes to begin."}
          </p>
          <div className="mt-8"><Link href={CTA_HREF} className={css.cta}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</Link></div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

export default function LandingPage() {
  return (
    <div className={`site-zoom ${css.root} ${display.variable} min-h-screen bg-[#FAFAF7]`}>
      <UniversityRibbon />
      <LandingNav />
      <Hero />
      <StepStory wrap={WRAP} />
      <DeskBoard />
      {/* The light page opens out over the dark desk. */}
      <div className={css.under}>
        <div className={`${css.sheet} overflow-clip`}>
          <div className={`${WRAP} grid gap-7 pb-2 pt-12 md:pt-16`}>
            <Inception />
            <Frameworks />
          </div>
          <div className="h-12 md:h-16" />
        </div>
      </div>
      <Industries />
      <div className={css.under}>
        <div className={`${css.sheet} overflow-clip`}>
          <Program />
        </div>
      </div>
      <MentorBand className="bg-[#FAFAF7] pb-16" />
      <Weeks />
      <Tracks />
      <Record />
      <Universities />
      <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-[#FAFAF7]">
        <div className={`${WRAP} ${PAD}`}>
          <Head sub="Everything you need to know before you start.">Frequently asked questions</Head>
          <FaqDeck faqs={FAQS}>
            <div className="max-w-[760px]"><Faq items={FAQS} /></div>
          </FaqDeck>
        </div>
      </section>
      <Closing />
    </div>
  );
}
