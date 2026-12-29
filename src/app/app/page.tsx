"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Card } from "@/components/ui/primitives";
import { BandFact, Block, Leaf, PageBand, btnBand } from "@/components/app/page-band";
import { CountUp } from "@/components/app/count-up";
import { Icon } from "@/components/ui/icon";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { catalog, type Program } from "@/lib/catalog";
import { useCachedQuery } from "@/lib/use-query";
import { useMethodBadges } from "@/components/badges/use-method-badges";
import { OrgLogo } from "@/components/app/org-logo";
import { ProgramTabs } from "@/components/app/program-tabs";
import { LRN_CHIP } from "@/lib/tones";
import { TRACK_PREVIEWS, type TrackPreview } from "@/lib/track-previews";
import { startWelcomeTour } from "@/components/app/welcome-tour";
import { AccessBanner } from "@/components/app/access-banner";
import { AccessChip } from "@/components/app/access-chip";
import { DashboardOrgs } from "@/components/desk/org-drawer";
import { useDeskRecord, useStepDays, useTaskScores, averageScore, recordCounts, recordEmpty } from "@/lib/desk-record";
import { planOf, nextStep, dueText } from "@/lib/desk-plan";
import { firstAction, inFirstWeek } from "@/lib/desk/first-week";
import { CatchUpCard } from "@/components/desk/catch-up";
import { dueDate, fmtDay } from "@/lib/desk/model";
import { ALL_WEEKS_OPEN } from "@/lib/flags";
import { StepsByWeek } from "@/components/app/pace-charts";
import { MentorSessions } from "@/components/app/mentor-sessions";

/**
 * The task in hand, on the band: its steps as a pile of sheets, the nearest one the step to do next. A done step's
 * sheet is green, the one in hand indigo, the rest paper. With nothing to show yet the pile is drawn blank.
 */
const dueInk = (t: { state: string }) => (t.state === "submitted" ? "text-emerald-700" : t.state === "overdue" ? "text-rose-700" : "text-slate-600");

/** A task's steps at a glance: one square a step, filled for each one done. */
function StepSquares({ done, steps }: { done: number; steps: number }) {
  return (
    <span aria-hidden className="flex gap-[3px]">
      {Array.from({ length: steps }, (_, i) => <span key={i} className={`h-2 w-2 rounded-[2px] ${i < done ? "bg-emerald-600" : "bg-slate-200"}`} />)}
    </span>
  );
}

function TaskPile({ steps, done, at }: { steps: number; done: (n: number) => boolean; at: number }) {
  const n = Math.max(1, Math.min(steps || 6, 12));
  const gap = Math.min(22, 190 / n);
  return (
    <>
      <Block x={6} z={-20} w={300} h={8} d={150} tone="blank" />
      {Array.from({ length: n }, (_, k) => {
        const step = k + 1;
        const tone = !steps ? "blank" : done(step) ? "green" : step === at ? "steel" : "light";
        return (
          <Leaf key={step} x={18 + (n - 1 - k) * gap} z={-70 + (n - 1 - k) * 9} y={8} w={96} h={126} tone={tone} i={n - 1 - k} lean={-6}>
            <span className="flex h-full flex-col gap-[7px] p-2.5">
              <span className="font-mono text-[11px] font-semibold leading-none">{steps ? step : ""}</span>
              {[70, 92, 58, 80].map((w) => <span key={w} className="h-[5px] rounded-sm bg-current opacity-25" style={{ width: `${w}%` }} />)}
            </span>
          </Leaf>
        );
      })}
    </>
  );
}

/**
 * Locked-track preview — the industries + frameworks a mentee unlocks in GRC 301 / 501, shown
 * instead of live engagements. Curated in lib/track-previews (ordered by increasing criticality).
 */
function TrackPreviewSection({ preview, code }: { preview: TrackPreview; code?: string }) {
  return (
    <Reveal delay={0.08}>
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Icon name="shield" size={15} className="text-indigo-500" />
            <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">Frameworks you&apos;ll add in {code}</h2>
          </div>
          <span className="text-[11.5px] text-slate-500 font-medium">{preview.frameworks.length} frameworks</span>
        </div>
        <p className="text-[12.5px] text-slate-500 tracking-tight leading-relaxed mb-3.5 max-w-2xl" style={{ textWrap: "pretty" }}>{preview.summary}</p>
        <div className="flex flex-wrap gap-1.5">
          {preview.frameworks.map((f) => (
            <span key={f} className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11.5px] font-medium tracking-tight bg-slate-50 text-slate-700 ring-1 ring-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />{f}
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">Industries in this track</h2>
          <span className="text-[11.5px] text-slate-500 font-medium">{preview.orgs.length} organisations</span>
        </div>
        <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {preview.orgs.map((o) => (
            <StaggerItem key={o.id} className="h-full">
              <div className="group flex h-full flex-col gap-3 rounded-xl p-4 ring-1 bg-slate-50/60 ring-slate-200">
                <div className="flex items-center gap-3">
                  <OrgLogo org={o} className="w-11 h-11 rounded-xl text-[13px]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold tracking-tight text-slate-900 truncate">{o.name}</div>
                    <div className="text-[11px] text-slate-500 tracking-tight truncate">{o.subIndustry}</div>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 h-5 rounded-full text-[10px] font-semibold tracking-tight ring-1 bg-slate-100 text-slate-500 ring-slate-200">
                    <Icon name="lock" size={9} /> Locked
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 h-[19px] px-1.5 rounded-md text-[10px] font-medium tracking-tight ring-1 ${LRN_CHIP[o.tone] ?? LRN_CHIP.indigo}`}>
                    <Icon name="briefcase" size={10} /> {o.industry}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 tracking-tight truncate">
                    <Icon name="mapPin" size={10} className="shrink-0" /> {o.hq}
                  </span>
                </div>
                <p className="text-[12px] text-slate-500 tracking-tight leading-relaxed line-clamp-2" style={{ textWrap: "pretty" }}>{o.blurb}</p>
                <div className="flex flex-wrap gap-1 pt-3 mt-auto border-t border-slate-200">
                  {o.standards.map((s) => (
                    <span key={s} className="inline-flex items-center px-1.5 h-[18px] rounded text-[10px] font-mono tracking-tight bg-white text-slate-600 ring-1 ring-slate-200">{s}</span>
                  ))}
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Card>
    </div>
    </Reveal>
  );
}

/**
 * The dashboard reads one thing: this account's Working Desk work (desk_progress) over the desk's
 * catalogue — the same record My Submissions and Reports count from (lib/desk-record), and the same
 * dates the desk shows (lib/desk-plan). Nothing here is shared demo data or the old activity table.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const methodBadges = useMethodBadges();
  const scores = useTaskScores();
  const avgScore = scores ? averageScore(scores) : null;
  const [programId, setProgramId] = useState("grc101");
  const { data: programsRaw } = useCachedQuery("programs", () => catalog.programs());
  const programs: Program[] = useMemo(() => (programsRaw ? [...programsRaw].sort((a, b) => a.order - b.order) : []), [programsRaw]);
  const { state, desk, progress, start, retry } = useDeskRecord();
  const stepDays = useStepDays();
  // The desk's own rule for an open week (desk-app.tsx), so "not open yet" means the same here.
  const preview = ALL_WEEKS_OPEN || user?.role === "admin";

  const program = programs.find((p) => p.id === programId);
  const locked = programId !== "grc101" || program?.status === "locked";
  const trackPreview = locked ? TRACK_PREVIEWS[programId] : undefined;
  const first = user?.firstName || "there";
  const noStart = !user?.startDate;

  const plan = useMemo(() => (desk ? planOf(desk, progress, start, preview) : []), [desk, progress, start, preview]);
  const counts = desk ? recordCounts(desk, progress) : null;
  // The certification path GRC 101 builds toward: its ISO/IEC 27001 Lead Implementer modules (LI-01…), each run as
  // steps inside a host task. A module is done when every step tagged with it is done.
  const liModules = desk
    ? Object.keys(desk.li).map((id) =>
        Object.values(desk.tasks).every((t) => t.steps.every((s) => s.li !== id || !!progress.done[`${t.id}-${s.n}`])),
      )
    : [];
  const next = desk ? nextStep(desk, progress, plan) : null;
  const started = !recordEmpty(progress);
  const allIn = !!counts && counts.tasksSubmitted === counts.tasks;
  // Every open task handed in, more to come: the next week's opening date.
  const waiting = !next && !allIn ? plan.find((t) => t.state === "not-open") : undefined;
  // The task the learner is on, with its date: never a later week's, which they have not reached.
  const dueNext = next?.task;
  // The first week (UX101 W10): one big action, by the learner's own next task (nextTask), the rest secondary.
  const act = desk ? firstAction(desk, progress) : null;
  const firstWeek = !!desk && inFirstWeek(desk, progress);
  // In steps, as the top bar counts it: the two sit on the same screen and must say the same number.
  const pctSteps = counts?.steps ? Math.round((counts.stepsDone / counts.steps) * 100) : 0;

  if (!locked && state === "loading") {
    // Shaped like the page: the band, then the rows under it.
    return (
      <div className="page-shell space-y-5" aria-busy="true" aria-label="Loading your dashboard">
        <div className="stage h-[252px] rounded-xl" />
        <Skeleton className="h-[96px] rounded-xl" />
        <Skeleton className="h-[188px] rounded-xl" />
      </div>
    );
  }

  let headline: React.ReactNode;
  let cta: { href: string; label: string } | null = { href: "/app/desk", label: "Open the Working Desk" };
  if (locked) {
    headline = <>{program?.code} unlocks after you finish the previous track. Preview its engagements below.</>;
    cta = null;
  } else if (state === "failed") {
    headline = <>Your saved desk work did not load. It is safe on the server; check your connection and try again.</>;
    cta = null;
  } else if (noStart) {
    headline = <>Your first step: open the Working Desk and pick the day your 12 weeks begin. Every due date counts from it.</>;
  } else if (next) {
    headline = <>{started ? "Your next step is" : "Your first step is"} <span className="font-medium text-white">{next.task.id} step {next.n}</span> — {next.task.title}.</>;
    cta = { href: act && act.task.id === next.task.id ? act.href : next.href, label: act && act.task.id === next.task.id ? act.label : started ? "Continue" : "Start step 1" };
  } else if (allIn) {
    headline = <>Every GRC 101 task is submitted.</>;
  } else if (waiting) {
    headline = <>Every open task is submitted. Week {waiting.week} opens {fmtDay(dueDate(start, (waiting.week - 1) * 7))}.</>;
  }

  const stepDone = (n: number) => !!next && !!progress.done[`${next.task.id}-${n}`];
  const row = "flex items-center justify-between gap-4 px-4 py-3.5";
  // The week the learner is working in, and its tasks, from the same plan the desk and the Calendar read.
  const weekNow = next?.task.week ?? 0;
  const thisWeek = plan.filter((t) => t.week === weekNow);

  return (
    <div className="page-shell space-y-5">
      <PageBand
        data-tour="dash-hero"
        title={<>Good to see you, {first}.</>}
        top={
          <>
            <span className="flex items-center gap-2 text-[13px] text-[var(--stage-muted)]">
              <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${locked ? "bg-amber-300" : "bg-emerald-300"}`} />
              {locked ? `${program?.code ?? "Track"}, locked` : started ? "Pick up where you left off" : "Not started yet"}
            </span>
            <AccessChip variant="dark" />
            {programs.length > 0 && <span className="sm:ml-auto"><ProgramTabs programs={programs} value={programId} onChange={setProgramId} variant="dark" /></span>}
          </>
        }
        facts={
          !locked && counts ? (
            <div data-tour="dash-stats" className="contents">
              <BandFact label="Steps done" value={<CountUp value={counts.stepsDone} />} of={counts.steps} />
              <BandFact label="Decisions made" value={<CountUp value={counts.decisionsDone} />} of={counts.decisions} />
              <BandFact label="Tasks submitted" value={<CountUp value={counts.tasksSubmitted} />} of={counts.tasks} />
              {noStart ? (
                <BandFact label="Due dates start when you pick your start date" value="None yet" />
              ) : dueNext ? (
                <BandFact tone={dueNext.state === "overdue" ? "rose" : "plain"} label={`${dueNext.state === "not-reached" ? "Next task, planned for" : "Next task due"} ${fmtDay(dueNext.due)}`} value={dueNext.id} />
              ) : (
                <BandFact tone="green" label="Nothing open is due" value="Clear" />
              )}
            </div>
          ) : undefined
        }
        action={
          <>
            {cta && <Link href={cta.href} className="btn-stage max-sm:!px-3 max-sm:!text-[15px]">{cta.label}</Link>}
            {!locked && state === "failed" && <button onClick={retry} className="btn-stage">Try again</button>}
            {!locked && !started && !noStart && firstWeek && <Link href="/app/desk#W0" className={btnBand} title="About 60 to 90 minutes, optional">Week 0 warm-up</Link>}
            <button onClick={startWelcomeTour} className={btnBand}><Icon name="help" size={16} /> Guide</button>
          </>
        }
        object={locked ? undefined : <TaskPile steps={next?.task.steps ?? 0} done={stepDone} at={next?.n ?? 0} />}
      >
        <p>{headline}</p>
        {!locked && next && !noStart && <p className="mt-1 text-[var(--stage-muted)]">{next.task.stepsDone} of {next.task.steps} steps done, {dueText(next.task).toLowerCase()}.</p>}
      </PageBand>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white empty:hidden"><AccessBanner /></div>

      {/* Two or more weeks behind the calendar: a new plan is offered here and on the desk, in place of red. */}
      {!locked && desk && !noStart && state === "ready" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white empty:hidden">
          <CatchUpCard desk={desk} progress={progress} start={start} accessEnd={user?.accessExpiresOn} />
        </div>
      )}

      {!locked && !noStart && state === "ready" && user?.mentorSessions && (
        <div className="rounded-xl bg-[var(--stage-raise)] p-3 text-white"><MentorSessions /></div>
      )}

      {locked && trackPreview && <TrackPreviewSection key={programId} preview={trackPreview} code={program?.code} />}

      {!locked && (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
          <div className="min-w-0 space-y-7">
          {thisWeek.length > 0 && (
            <section aria-labelledby="dash-week-h">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 id="dash-week-h" className="m-0 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">Week {weekNow} tasks</h2>
                <Link href="/app/calendar" className="focus-ring rounded-sm text-[14px] font-medium text-indigo-700 underline decoration-indigo-200 underline-offset-[3px] hover:decoration-indigo-700">Calendar</Link>
              </div>
              <ul className="m-0 list-none divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white p-0">
                {thisWeek.map((t) => (
                  <li key={t.id}>
                    <Link href={`/app/desk#${t.id}`} className="row-link focus-ring flex items-center gap-4 px-4 py-3 no-underline">
                      <span className="w-[46px] shrink-0 rounded-md border border-slate-200 bg-slate-50 py-0.5 text-center font-mono text-[13px] font-medium text-slate-700">{t.id}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium text-slate-900">{t.title}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <StepSquares done={t.stepsDone} steps={t.steps} />
                          <span className="whitespace-nowrap font-mono text-[13px] tabular-nums text-slate-600">{t.stepsDone} / {t.steps}</span>
                          <span className={`whitespace-nowrap text-[13px] sm:hidden ${dueInk(t)}`}>{dueText(t)}</span>
                        </span>
                      </span>
                      <span className={`shrink-0 text-right text-[13px] max-sm:hidden ${dueInk(t)}`}>{dueText(t)}</span>
                      <Icon name="chevronRight" size={16} className="row-go shrink-0 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section data-tour="dash-orgs" aria-labelledby="dash-orgs-h">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="dash-orgs-h" className="m-0 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">Your organisations</h2>
              <span className="text-[13px] text-slate-500">Open one for its full profile</span>
            </div>
            <DashboardOrgs />
          </section>
          {desk && !noStart && stepDays && <StepsByWeek desk={desk} p={progress} start={start} days={stepDays} />}
          </div>

          <div className="min-w-0 space-y-7">
          {plan.length > 0 && desk && (
            <section aria-labelledby="dash-plan-h">
              <h2 id="dash-plan-h" className="m-0 mb-3 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">The {desk.weeks.length} weeks</h2>
              {/* One cell a week, one square a task: green submitted, steel in hand, grey not reached. Words under it say the same. */}
              <ol className="m-0 grid list-none grid-cols-6 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 p-0">
                {desk.weeks.map((w) => {
                  const tasks = plan.filter((t) => t.week === w.n);
                  const here = w.n === weekNow;
                  return (
                    <li key={w.n} className={`flex min-h-[62px] flex-col justify-between gap-2 px-2.5 py-2 ${here ? "bg-indigo-50" : "bg-white"}`}>
                      <span className={`font-mono text-[13px] tabular-nums ${here ? "font-semibold text-indigo-800" : "text-slate-600"}`}>W{w.n}</span>
                      <span className="flex flex-wrap gap-1" aria-label={`${tasks.filter((t) => t.state === "submitted").length} of ${tasks.length} tasks submitted`}>
                        {tasks.map((t) => <span key={t.id} title={t.id} className={`h-2.5 w-2.5 rounded-[2px] ${t.state === "submitted" ? "bg-emerald-600" : t.stepsDone > 0 || t.id === next?.task.id ? "bg-[var(--accent)]" : "bg-slate-200"}`} />)}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <p className="m-0 mt-2 text-[13px] text-slate-600">One square a task. Green is submitted, indigo is the one in hand.</p>
            </section>
          )}
          {counts && (
            <section data-tour="dash-grid" aria-labelledby="dash-record-h" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <h2 id="dash-record-h" className="m-0 border-b border-slate-100 px-4 py-3.5 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">Your record so far</h2>
              <ul className="m-0 list-none divide-y divide-slate-100 p-0 text-[15px]">
                <li>
                  <Link href="/app/badges" className={`row-link focus-ring ${row} text-slate-700 no-underline`}>
                    <span>Method badges earned</span>
                    <span className="flex items-center gap-2 font-mono text-[14px] font-medium tabular-nums text-slate-900">{methodBadges ? `${methodBadges.earned} / ${methodBadges.total}` : "None yet"}<Icon name="chevronRight" size={15} className="row-go text-slate-400" /></span>
                  </Link>
                </li>
                <li>
                  <Link href="/app/submissions" className={`row-link focus-ring ${row} text-slate-700 no-underline`}>
                    <span>Average automated score</span>
                    <span className="flex items-center gap-2 font-mono text-[14px] font-medium tabular-nums text-slate-900">{avgScore !== null ? `${avgScore} / 100` : "None released yet"}<Icon name="chevronRight" size={15} className="row-go text-slate-400" /></span>
                  </Link>
                </li>
                {liModules.length > 0 && (
                  <li>
                    <Link href="/app/certification" title="Your ISO/IEC 27001 Lead Implementer syllabus path. Practice for the role: the accredited certificate comes from an exam body, not from grcmentor" className={`row-link focus-ring ${row} text-slate-700 no-underline`}>
                      <span>Lead Implementer modules, ISO/IEC 27001</span>
                      <span className="flex items-center gap-2 font-mono text-[14px] font-medium tabular-nums text-slate-900">{liModules.filter(Boolean).length} / {liModules.length}<Icon name="chevronRight" size={15} className="row-go text-slate-400" /></span>
                    </Link>
                  </li>
                )}
                <li className={`${row} text-slate-700`}>
                  <span>Programme steps done</span>
                  <span className="flex min-w-0 flex-1 items-center justify-end gap-3">
                    <span className="h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-slate-100"><span className="draw-once block h-full rounded-full bg-[var(--accent)]" style={{ width: `${pctSteps}%` }} /></span>
                    <span className="w-[52px] text-right font-mono text-[14px] font-medium tabular-nums text-slate-900">{pctSteps}%</span>
                  </span>
                </li>
              </ul>
              {!started && <p className="m-0 border-t border-slate-100 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">Nothing done on the desk yet. These fill in as you complete steps there.</p>}
            </section>
          )}
          </div>
        </div>
      )}

      <p className="m-0 pb-4 pt-1 text-center text-[13px] text-slate-500">grcmentor, {program?.title ?? "GRC 101 Foundations"}</p>
    </div>
  );
}
