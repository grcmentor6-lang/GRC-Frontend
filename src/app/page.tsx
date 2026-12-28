import Link from "next/link";
import { MentorBand } from "@/components/landing/mentor-band";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHead } from "@/components/ui/primitives";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Faq, type FaqEntry } from "@/components/landing/faq";
import { DeskDemo } from "@/components/landing/desk-demo";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import { AccountLink } from "@/components/landing/account-cta";
import { Tilt } from "@/components/landing/tilt";
import { ControlFloor } from "@/components/landing/control-floor";
import { ControlWall, type WallTheme } from "@/components/landing/control-wall";
import { ISO27001 } from "@/lib/library/iso27001";
import m from "@/components/landing/site-motion.module.css";
import iw from "@/components/landing/industry-wall.module.css";
import { WAITLIST_MODE } from "@/lib/flags";
import { FOUNDATION_PRICE } from "@/lib/billing";
import { INCEPTION_BADGE, PARENT_COMPANY } from "@/lib/inception";

// ============ CONTENT (ported from the mockup) ============
// Industry photos served straight from the Unsplash CDN (sized + cropped via query params).
const UNSPLASH = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=70`;
// `grc101`: the two sectors GRC 101's client organisations come from (desk catalogue `orgs`).
const INDUSTRIES: { label: string; icon: IconName; image: string; grc101?: boolean; role?: string }[] = [
  { label: "Technology & IT Services", icon: "cube", image: UNSPLASH("photo-1518770660439-4636190af475") },
  { label: "Banking & Financial Services", icon: "briefcase", image: UNSPLASH("photo-1554224155-6726b3ff858f") },
  { label: "Healthcare & Life Sciences", icon: "shield", image: UNSPLASH("photo-1576091160550-2173dba999ef") },
  { label: "Business Process Outsourcing", icon: "refresh", image: UNSPLASH("photo-1556761175-5973dc0f32e7"), grc101: true, role: "You work inside this one" },
  { label: "Legal & Consulting Services", icon: "book", image: UNSPLASH("photo-1589829545856-d10d557cf95f") },
  { label: "E-commerce & Retail", icon: "grid", image: UNSPLASH("photo-1556742049-0cfed4f6a45d") },
  { label: "Manufacturing & Industrial", icon: "layers", image: UNSPLASH("photo-1581091226825-a6a2a5aee158") },
  { label: "Government & Public Sector", icon: "flag", image: UNSPLASH("photo-1529107386315-e1a2ed48a620") },
  { label: "Transportation & Logistics", icon: "send", image: UNSPLASH("photo-1519003722824-194d4455a60c") },
  { label: "Education", icon: "book", image: UNSPLASH("photo-1523240795612-9a054b0db644"), grc101: true, role: "Your worked examples come from here" },
  { label: "Media & Telecommunications", icon: "chat", image: UNSPLASH("photo-1522071820081-009f0129c71c") },
  { label: "Energy & Utilities", icon: "bolt", image: UNSPLASH("photo-1466611653911-95081537e5b7") },
];

// Every line here is a claim about the product as it ships: the Working Desk, 25 tasks over
// 12 weeks, checked automatically against the answer key (no human mentor review) (backend/app/services/desk_record.py). Keep it that way.
const PROGRAM: { title: string; icon: IconName; tone: string; body: string }[] = [
  { title: "Real-world task experience", icon: "desk", tone: "indigo", body: "Join a Group GRC Office and work real tasks for a simulated BPO that runs call centres from Manila: real files, inboxes, registers and policies, not slides." },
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
  { q: "How does the programme actually work?", a: "You join the Group GRC Office of a simulated BPO in Manila and work on one engagement, ISO/IEC 27001 certification readiness, over 12 weeks and 25 tasks, with worked examples from a second organisation, an EdTech company. Each task is a short set of steps — check a file, make a decision, fill in a register, answer an inbox message — and every step gives you feedback. Everything is checked automatically against answer keys held on the server, and there is no human mentor review." },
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
        <div className={m.ruled} />
        <ControlFloor />
        <div className={m.heroShade} />
      </div>
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-12 md:pt-14 pb-14 lg:pb-32 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-20 items-center">
        <Stagger amount={0}>
        <StaggerItem><div className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-white ring-1 ring-slate-200/70 text-[12px] font-medium text-slate-600 tracking-tight">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" /> Hands-on GRC experience
        </div></StaggerItem>
        <StaggerItem><h1 className="font-display mt-5 text-[36px] md:text-[48px] font-semibold tracking-[-0.035em] text-slate-900 leading-[1.04]" style={{ textWrap: "balance" }}>
          Become a job{"\u2011"}ready <span className="text-indigo-600">GRC professional</span> through real work.
        </h1></StaggerItem>
        <StaggerItem><p className="mt-5 text-[16px] md:text-[17px] text-slate-500 leading-relaxed tracking-tight max-w-xl" style={{ textWrap: "pretty" }}>
          Gain practical GRC experience from anywhere in the world by working real tasks for simulated organisations, each checked automatically against an answer key. Learn with the support of human and AI mentors, and develop skills aligned to industry standards and mapped to the roles you are aiming for.
        </p></StaggerItem>
        <StaggerItem className="mt-7 flex items-center gap-3 flex-wrap">
          <AccountLink href={CTA_HREF} className={`${m.press} focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-700 transition-colors shadow-[0_8px_24px_-8px_rgba(79,70,229,0.7)]`} icon={<Icon name="arrowRight" size={15} />}>{WAITLIST_MODE ? "Enrol now" : "Start GRC 101"}</AccountLink>
          <a href="#tracks" className={`${m.press} focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white ring-1 ring-slate-300 text-slate-900 text-[14px] font-semibold tracking-tight no-underline hover:bg-slate-100`}>
            Explore tracks
          </a>
        </StaggerItem>
        {/* What GRC 101 leads to, where the counts used to sit (owner, 16 Nov 2026). The Lead Implementer topics are the
            desk's own LI-01 to LI-18 extension steps; the certificate itself is an exam body's, and the card says so. */}
        <StaggerItem className="mt-9 max-w-xl rounded-2xl bg-white ring-1 ring-indigo-200 shadow-[0_24px_40px_-20px_rgba(8,7,32,0.8)] overflow-hidden">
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
        </StaggerItem>
        </Stagger>
        <Tilt>
          <div className={m.pose}>
            <div className={m.desk}>
              {/* The sheets the desk's work turns into, standing behind it: a certificate and a CV, blank here. */}
              <div aria-hidden className={m.behind} style={{ transform: "translate3d(78px, -46px, -210px)" }}><i style={{ left: "62%", top: 26, width: "28%" }} /><i style={{ left: "70%", top: 44, width: "20%" }} /></div>
              <div aria-hidden className={m.behind} style={{ transform: "translate3d(38px, -24px, -105px)", background: "#3a3590" }}><i style={{ left: "74%", top: 22, width: "20%" }} /></div>
              <div className="paper"><DeskDemo /></div>
            </div>
          </div>
        </Tilt>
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
    <section id="industries" className="relative scroll-mt-20 overflow-clip border-y border-slate-200/60 bg-[#F4F5F8]">
      <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="Where you'll work" icon="grid" sub="GRC 101 puts you inside one of them — a customer-operations BPO — with worked examples from an EdTech platform holding student data. The rest are where the same skills take you.">
          Industries that hire <span className="text-indigo-600">GRC</span> talent
        </SectionHead>
        <Tilt deg={4} className="mt-12">
          <ul className={iw.wall}>
            {INDUSTRIES.map((i) => (
              <li key={i.label} className={`${iw.tile} ${i.grc101 ? iw.ours : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.grc101 ? i.image.replace(/w=\d+/, "w=900") : i.image} alt="" loading="lazy" />
                {!i.grc101 && <span aria-hidden className={iw.ink} />}
                <span aria-hidden className={iw.dusk} />
                {i.grc101 && <span className={iw.chip}>In GRC 101</span>}
                <span className={iw.name}>
                  {!i.grc101 && <Icon name={i.icon} size={17} />}
                  <span>{i.label}</span>
                  {i.grc101 && <small>{i.role}</small>}
                </span>
              </li>
            ))}
          </ul>
        </Tilt>
      </div>
    </section>
  );
}

// Added 28 Dec 2026 (owner: "if you want to add something it is up to you"). The counts are the standard's own, and
// every one of the 93 is cited by a GRC 101 task (public/desk/sample.json).
const ANNEX_A: WallTheme[] = ISO27001.groups
  .filter((g) => g.unit === "controls")
  .map((g) => ({ name: g.name, controls: g.items.map((i) => [i.ref.replace("Annex A ", ""), i.title]) }));

function Controls() {
  return (
    <section id="controls" className="relative overflow-clip">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="font-display text-[28px] md:text-[34px] font-semibold tracking-[-0.03em] leading-[1.1] text-slate-900" style={{ textWrap: "balance" }}>All 93 controls, in one engagement</h2>
          <p className="mt-3 text-[15px] leading-relaxed tracking-tight text-slate-600" style={{ textWrap: "pretty" }}>
            Annex A of ISO/IEC 27001:2022 lists 93 controls in four themes. GRC 101 works through every one of them in its tasks. Point at a block, or tap it, to see which control it is.
          </p>
        </div>
        <div className="mt-8"><ControlWall themes={ANNEX_A} /></div>
      </div>
    </section>
  );
}

function Program() {
  return (
    <section id="program" className="relative scroll-mt-20 bg-[#f3f4fb]">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-20">
        <SectionHead eyebrow="How it works" icon="sparkle" sub="A programme built around doing the work — not watching lectures.">
          How <span className="text-indigo-600">GRC 101</span> works
        </SectionHead>
        <Stagger className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROGRAM.map((p, i) => (
            // The first card spans two columns, so five cards tile with no hole (2+1 / 1+1+1, or 2 / 2+2 on md).
            <StaggerItem key={p.title} className={i === 0 ? "md:col-span-2" : ""}><div className={`${m.deal} ${m.lift} group`}><div className={`${m.face} relative h-full bg-white rounded-2xl ring-1 ring-slate-200/70 p-6`}>
              <span className="absolute top-5 right-6 font-mono text-[13px] font-semibold tabular-nums text-slate-400 transition-colors group-hover:text-indigo-400">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={m.tile}><Icon name={p.icon} size={21} /></span>
              <h3 className="mt-6 text-[17px] font-semibold tracking-tight text-slate-900">{p.title}</h3>
              <p className="mt-2 text-[14px] text-slate-600 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{p.body}</p>
            </div></div></StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section id="tracks" className="scroll-mt-20">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-16 pb-20">
        <SectionHead eyebrow="Career tracks" icon="rocket" sub="A progression from practitioner to leader — start where you are and build a portfolio of checked work.">
          Choose your <span className="text-indigo-600">track</span>
        </SectionHead>
        <Stagger className={`${m.stairs} mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-7 lg:items-end lg:border-b lg:border-slate-200`}>
          {TRACKS.map((t, n) => (
            <StaggerItem key={t.code} className="flex flex-col"><div className={m.step} style={{ "--n": n } as React.CSSProperties}><div className={`${m.stands} relative flex-1 rounded-2xl overflow-hidden ring-1 p-6 flex flex-col text-white ${n === 0 ? "ring-[#7d77ea]" : "ring-white/10"}`} style={{ background: n === 0 ? "linear-gradient(165deg, #4a43c4 0%, #312c8a 70%)" : "linear-gradient(165deg, #302c7a 0%, #221e5c 70%)" }}>
              <div className="relative flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] tracking-wide text-indigo-200 bg-[#17153f]/40 ring-1 ring-white/15 rounded px-1.5 py-0.5">{t.title}</span>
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
                <Link href={`/tracks/${t.code.toLowerCase().replace(/\s+/g, "-")}`} className="focus-ring relative mt-5 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl paper bg-white hover:bg-indigo-50 text-indigo-700 text-[13px] font-semibold tracking-tight no-underline transition-colors">
                  Know more <Icon name="arrowRight" size={14} />
                </Link>
              ) : (
                <div className="relative mt-5 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/10 ring-1 ring-white/15 text-indigo-100/80 text-[13px] font-semibold tracking-tight">
                  Coming soon
                </div>
              )}
              </div>
              {/* The step this track stands on: each one higher than the last. */}
              <span aria-hidden className={m.plinth} />
            </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

// The university partnership is its own page (/universities), linked from the header. These two also lead to it:
// a ribbon above the nav, and a band between the tracks and the FAQ.
function UniversityRibbon() {
  return (
    <Link href="/universities" className="group block bg-[#3f38b8] text-white hover:bg-[#4740d4] transition-colors duration-150 no-underline">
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
    <section id="universities" className="scroll-mt-20 pt-20">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pb-20">
        <div className={`${m.band} relative overflow-hidden rounded-3xl text-white ring-1 ring-white/10`} style={{ background: "linear-gradient(135deg, #262262 0%, #37318f 100%)" }}>
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
          <div className="relative grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center px-7 py-10 md:px-12 md:py-12">
            <div>
              <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-emerald-400/15 ring-1 ring-emerald-400/40 text-[12px] font-semibold tracking-tight text-emerald-200">
                <Icon name="book" size={13} /> For universities
              </div>
              <h2 className="font-display mt-4 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1]" style={{ textWrap: "balance" }}>
                Bring GRC 101 to your campus. <span className="text-emerald-300">Your university facilitates, we deliver.</span>
              </h2>
              <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed tracking-tight text-indigo-100/90" style={{ textWrap: "pretty" }}>
                A partnership that gives your students 12 weeks of checked, real-world GRC work alongside your curriculum, with a defined route to internships at GRC Department.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/universities" className="focus-ring inline-flex items-center gap-2 h-12 px-6 rounded-xl paper bg-white text-indigo-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-50 active:scale-[0.98] transition-[background-color,transform] shadow-sm">
                  See the university partnership <Icon name="arrowRight" size={15} />
                </Link>
                <Link href="/waitlist?audience=university" className="focus-ring inline-flex items-center h-12 px-5 rounded-xl bg-white/10 ring-1 ring-white/25 text-white text-[14px] font-semibold tracking-tight no-underline hover:bg-white/15 transition-colors">
                  Request a proposal
                </Link>
              </div>
            </div>
            <div className="rounded-2xl bg-white/[0.05] ring-1 ring-white/10 divide-y divide-white/10">
              {points.map(([big, line], i) => (
                <div key={big} style={{ "--i": i } as React.CSSProperties} className={`${m.line} flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-4`}>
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
          <div className="paper shrink-0 rounded-xl bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={INCEPTION_BADGE} alt="NVIDIA Inception Program" width={180} height={67} className="block w-[160px] md:w-[180px] h-auto" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-[19px] md:text-[21px] font-semibold tracking-[-0.02em] text-slate-900">NVIDIA Inception Program Member</h2>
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
      <section className="relative overflow-hidden border-t border-slate-200/60">
        <div className="pointer-events-none absolute inset-0">
          <div className={m.ruled} />
          <ControlFloor mode="close" />
          <div className={m.closeShade} />
        </div>
        <div className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-20 pb-24 lg:pb-[340px]">
          <div className="text-center">
            <h2 className="font-display relative text-[32px] md:text-[48px] text-slate-900 font-semibold tracking-[-0.03em] leading-tight">Ready to build a GRC career?</h2>
            <p className="relative mt-3 text-[17px] text-slate-600 tracking-tight max-w-xl mx-auto" style={{ textWrap: "pretty" }}>
              {WAITLIST_MODE
                ? "We're onboarding in batches. Enrol now and we'll let you know the moment your place opens."
                : "Start GRC 101 today — your first task takes minutes to begin."}
            </p>
            <AccountLink href={CTA_HREF} className={`${m.press} focus-ring relative mt-7 inline-flex items-center gap-2 h-12 px-6 rounded-xl paper bg-white text-indigo-700 text-[14px] font-semibold tracking-tight no-underline hover:bg-indigo-50 transition-colors shadow-sm`} icon={<Icon name="arrowRight" size={15} />}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</AccountLink>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="site-zoom night min-h-screen">
      <UniversityRibbon />
      <Nav active="/" />
      <Hero />
      <Inception />
      <Frameworks />
      <Controls />
      <Industries />
      <Program />
      <MentorBand className="bg-[#f3f4fb] pb-16" />
      <Tracks />
      <Universities />
      <section id="faq" className="overflow-x-clip bg-[#F4F5F8] border-t border-slate-200/60">
        <div className="max-w-[760px] lg:max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-16 lg:pt-20 pb-14 lg:pb-24">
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
