"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Icon } from "@/components/ui/icon";
import { ExtendAccessCard } from "@/components/app/extend-access-card";
import { MethodMedal } from "@/components/badges/method-medal";
import { BandFact, Block, PageBand, Stand } from "@/components/app/page-band";
import { Ring } from "@/components/app/pace-charts";
import { replayBadge } from "@/components/badges/badge-reveal";
import { loadDesk, type Desk } from "@/lib/desk/model";
import { useProgress, type Progress } from "@/lib/desk/progress";
import { useTaskScores } from "@/lib/desk-record";
import { BADGES, CAPSTONE, DIST_AVG, DIST_MIN, NO_BADGE, PASS, badgeOfTask, criteriaText, summarise, type BadgeStanding, type BadgeState, type MethodBadge, type Scores } from "@/lib/desk/badges";

/**
 * Badges — the GRC 101 method badges (pack v1.9.0): one per family of GRC work methods the mentee
 * practises on submitted deliverables, plus the capstone. Read from the Working Desk's progress and the
 * task scores the server releases at submission (GET /me/record: each pick re-checked against its key).
 */
export default function BadgesPage() {
  const { user } = useAuth();
  const [desk, setDesk] = useState<Desk | null>(null);
  useEffect(() => {
    loadDesk().then(setDesk, () => {});
  }, []);
  if (!desk || !user) return <div className="page-shell"><div className="h-64 animate-pulse rounded-md bg-slate-100" aria-busy="true" /></div>;
  return <Badges desk={desk} who={user.email} />;
}

const STATE: Record<BadgeState, { l: string; cls: string }> = {
  distinction: { l: "Earned with distinction", cls: "border-[#E9D48A] bg-[#FFFBEB] text-[#92400E]" },
  earned: { l: "Earned", cls: "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]" },
  "in-progress": { l: "In progress", cls: "border-[#C7CBF5] bg-[#EEF0FF] text-[#3730A3]" },
  "not-started": { l: "Not started", cls: "border-[#DDE1E8] bg-[#F7F8FA] text-[#5B6474]" },
};

function Pill({ s }: { s: BadgeState }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11.5px] font-semibold ${STATE[s].cls}`}>{STATE[s].l}</span>;
}

/** A task on a badge: green once submitted, with its released score, opening the task on the Working Desk. */
function TaskChip({ id, desk, p, muted, score }: { id: string; desk: Desk; p: Progress; muted?: boolean; score?: number }) {
  const done = !!p.submitted[id];
  return (
    <Link
      href={`/app/desk#${id}`}
      title={`${id} ${desk.tasks[id]?.title ?? ""}${done ? ` · submitted${score !== undefined ? ` · score ${score}` : ""}` : ""}`}
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11.5px] font-semibold no-underline focus-ring ${
        done ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]" : muted ? "border-[#E9ECF1] bg-white text-[#6B7280] hover:border-[#C9CED8]" : "border-[#DDE1E8] bg-white text-[#111827] hover:border-[#C9CED8]"
      }`}
    >
      {done && <Icon name="check" size={11} strokeWidth={3} />}
      {id}
      {done && score !== undefined && <span className="font-normal tabular-nums">· {score}</span>}
    </Link>
  );
}

/** "2 of 3 tasks submitted" — what stands between the mentee and the badge. */
function where(g: BadgeStanding) {
  if (g.state === "earned" || g.state === "distinction") return `Average ${Math.round(g.average ?? 0)}`;
  if (g.submitted === g.total && g.scored < g.total) return `All ${g.total} submitted · a task has no released score`;
  if (g.submitted === g.total) return `All ${g.total} submitted · a task scored below ${PASS}`;
  return `${g.submitted} of ${g.total} task${g.total === 1 ? "" : "s"} submitted`;
}

function Badges({ desk, who }: { desk: Desk; who: string }) {
  const { progress: p, status, retry } = useProgress(who);
  const scores = useTaskScores();
  // Until the server copy is read, `p` is the empty record: showing it would tell a mentee with
  // real work that they have not started.
  if (status === "failed")
    return (
      <div className="page-shell">
        <p className="rounded-md border border-[#DDE1E8] bg-white px-4 py-3 text-[13.5px] text-[#5B6474]">
          Your badges could not be loaded.{" "}
          <button type="button" onClick={() => retry()} className="font-semibold text-[#4338CA] hover:underline focus-ring">Try again</button>
        </p>
      </div>
    );
  if (status !== "ready" || !scores) return <div className="page-shell"><div className="h-64 animate-pulse rounded-md bg-slate-100" aria-busy="true" /></div>;
  return <BadgesBody desk={desk} p={p} scores={scores} />;
}

function BadgesBody({ desk, p, scores }: { desk: Desk; p: Progress; scores: Scores }) {
  // The same count the Dashboard and the CV show (summarise).
  const { rows, capstone: cap, earned } = summarise(p, scores);
  const dist = rows.filter((r) => r.g.state === "distinction").length;
  // Same count and wording as /app/submissions: every desk task, done = submitted.
  const submitted = desk.order.filter((t) => p.submitted[t]).length;

  return (
    <div className="page-shell space-y-5">
      <PageBand
        title="Badges"
        facts={
          <>
            <BandFact label="Method badges earned" value={earned} of={BADGES.length} tone={earned ? "green" : "plain"} />
            <BandFact label="With distinction" value={dist} />
            <BandFact label="Tasks submitted" value={submitted} of={desk.order.length} />
            <BandFact label="Method Portfolio" value={cap.state === "earned" ? "Earned" : earned} of={cap.state === "earned" ? undefined : BADGES.length} tone={cap.state === "earned" ? "green" : "plain"} />
          </>
        }
        action={<Link href="/app/desk" className="btn-stage">Open the Working Desk</Link>}
        object={
          // A cabinet: the nine method badges on three shelves, the capstone on top. Each medal is the learner's own.
          <>
            {[0, 1, 2].map((r) => <Block key={r} x={10} z={-30} y={r * 58} w={300} h={6} d={64} tone="blank" i={r} />)}
            {rows.map(({ b, g }, k) => (
              <Stand key={b.code} x={30 + (k % 3) * 96} z={-4} y={(2 - Math.floor(k / 3)) * 58 + 6} w={48} h={52} i={k + 3}>
                <MethodMedal badge={b} state={g.state} size={46} />
              </Stand>
            ))}
          </>
        }
      >
        <p>One badge for each family of GRC work methods you practise on the deliverables you submit (scored where an answer key exists), and a capstone for holding all of them. Badges are worked out from your submitted tasks and their released scores. Nothing here is awarded by hand.</p>
      </PageBand>

      <p className="flex items-start gap-2 rounded-md border border-[#DDE1E8] bg-[#F7F8FA] px-4 py-2.5 text-[13px] text-[#3F4757]">
        <Icon name="info" size={15} className="mt-0.5 shrink-0 text-[#4338CA]" />
        <span>
          <strong className="text-[#111827]">How a badge is earned:</strong> every task that earns it is submitted and its released score is at least {PASS}.{" "}
          <strong className="text-[#111827]">With distinction:</strong> the average is at least {DIST_AVG} and no task is below {DIST_MIN}.{" "}
          <strong className="text-[#111827]">A task&rsquo;s score</strong> is released when you submit it: the share of its decisions, Inbox replies and checked rows
          that match the answer key, out of 100.
        </span>
      </p>

      {/* The capstone: the method badges in one strip, each lit as it is earned. */}
      <section aria-labelledby="cap" className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-md border border-[#DDE1E8] bg-white px-5 py-4">
        <MethodMedal badge={CAPSTONE} state={cap.state} size={84} />
        <div className="min-w-[240px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="cap" className="text-[16px] font-bold text-[#111827]">{CAPSTONE.name}</h2>
            <span className="font-mono text-[11.5px] text-[#6B7280]">{CAPSTONE.code}</span>
            <Pill s={cap.state} />
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#3F4757]">{CAPSTONE.can}</p>
          <p className="mt-1 text-[12px] text-[#5B6474]">{criteriaText(CAPSTONE)}</p>
        </div>
        <ol aria-label="Method badges" className="flex flex-wrap gap-1.5">
          {rows.map(({ b, g }) => (
            <li key={b.code} title={`${b.name} · ${STATE[g.state].l}`}>
              <a href={`#${b.code}`} className="block rounded focus-ring">
                <MethodMedal badge={b} state={g.state} size={40} />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,460px),1fr))]">
        {rows.map(({ b, g }) => (
          <BadgeCard key={b.code} b={b} g={g} desk={desk} p={p} scores={scores} />
        ))}
      </div>

      <section aria-labelledby="no-badge" className="overflow-hidden rounded-md border border-[#DDE1E8] bg-white">
        <h2 id="no-badge" className="border-b border-[#DDE1E8] bg-[#F7F8FA] px-4 py-2.5 text-[12px] font-semibold text-[#3F4757]">
          Method families without a badge in GRC 101
        </h2>
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {NO_BADGE.map(([f, why]) => (
              <tr key={f}>
                <th scope="row" className="w-[30%] border-b border-r border-[#E9ECF1] px-4 py-2 text-left align-top font-semibold text-[#111827]">{f}</th>
                <td className="border-b border-[#E9ECF1] px-4 py-2 text-[#3F4757]">
                  {why}
                  {/* A task that earns no badge (F1.1) is still scored: its score shows here, as on My Submissions and Reports. */}
                  {desk.order.filter((t) => !badgeOfTask(t) && why.includes(t)).map((t) => (
                    <span key={t} className="ml-1.5 inline-block align-baseline">
                      <TaskChip id={t} desk={desk} p={p} score={scores[t] ?? undefined} />
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {earned > 0 && <ExtendAccessCard kind="badge" />}
    </div>
  );
}

function BadgeCard({ b, g, desk, p, scores }: { b: MethodBadge; g: BadgeStanding; desk: Desk; p: Progress; scores: Scores }) {
  return (
    <article id={b.code} className="flex scroll-mt-4 gap-4 rounded-md border border-[#DDE1E8] bg-white p-4">
      <div className="shrink-0">
        {/* A medal you hold plays its reveal again. */}
        {g.state === "earned" || g.state === "distinction" ? (
          <button type="button" onClick={() => replayBadge(b.code)} title="Play the badge reveal again" className="block rounded-md transition-transform duration-150 ease-out active:scale-[0.97] focus-ring">
            <MethodMedal badge={b} state={g.state} size={88} />
          </button>
        ) : (
          <MethodMedal badge={b} state={g.state} size={88} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="text-[15.5px] font-bold text-[#111827]">{b.name}</h2>
          <span className="font-mono text-[11.5px] text-[#6B7280]">{b.code}</span>
          <span className="ml-auto"><Pill s={g.state} /></span>
        </div>
        <p className="text-[12px] leading-snug text-[#5B6474]">
          <span className="font-semibold text-[#3F4757]">{b.family}</span> · {b.methods}
        </p>
        <p className="text-[13px] leading-relaxed text-[#111827]">{b.can}</p>
        <div className="grid gap-1.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-[108px] shrink-0 font-semibold text-[#3F4757]">Earned by</span>
            {b.earn.map((t) => <TaskChip key={t} id={t} desk={desk} p={p} score={scores[t] ?? undefined} />)}
          </div>
        </div>
        <div className="mt-auto flex items-start gap-2.5 border-t border-[#E9ECF1] pt-2 text-[12px] text-[#5B6474]">
          {g.state !== "earned" && g.state !== "distinction" && <Ring n={g.submitted} of={g.total} />}
          <p><span className="font-semibold text-[#3F4757]">{where(g)}.</span> {criteriaText(b)}</p>
        </div>
      </div>
    </article>
  );
}
