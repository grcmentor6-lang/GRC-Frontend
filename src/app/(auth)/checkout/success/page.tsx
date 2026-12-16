"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { billingApi, pollDecision, POLL_INTERVAL_MS } from "@/lib/checkout";
import { CONTACT } from "@/lib/legal";
import { SkeletonForm } from "@/components/ui/skeleton";

const CARD = "bg-white rounded-2xl ring-1 ring-slate-200/70 p-7";
const BTN = "focus-ring mt-5 h-10 w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-medium flex items-center justify-center no-underline";

// ponytail: written here, not read from the desk content: five lines that change only if the 12-week plan does.
const WEEKS: [string, string, string][] = [
  ["Weeks 1 to 2", "Foundation", "The standard, the organisation you work for, the scope of its ISMS and a first gap check. Ends with the Foundation Gate Exam."],
  ["Weeks 3 to 6", "Planning the ISMS", "Leadership, policy and roles. Risk assessment and assets. Risk treatment, the Statement of Applicability and objectives. Competence and documents."],
  ["Weeks 7 to 10", "Controls", "All 93 Annex A controls in 13 sprints: organizational, people, physical and technological."],
  ["Week 11", "Measure and audit", "Measurement, the internal audit programme and a maturity review."],
  ["Week 12", "Review and readiness", "Management review, corrective action, the auditor's requests and the Final Exam."],
];
const WORK: [string, string][] = [
  ["Govern", "Know the organisation, its laws and standards, its policies and who decides what."],
  ["Assess", "Know the assets, classify them, find the risks and rate them against the appetite."],
  ["Implement", "Put controls in place: map requirements to controls, manage suppliers, protect personal data, train people."],
  ["Assure", "Check that controls work: collect good evidence, test controls and access, answer the auditor."],
  ["Improve", "Track every finding to closure, report to management and respond to change."],
];
const DESK: [string, string][] = [
  ["One step at a time", "Each task opens on the Working Desk as a short list of steps. Every step has a \"Show me how\" guide you can start when you want it."],
  ["Checked straight away", "Your answers are checked against the answer key as you go, and the step tells you what to look at again."],
  ["An office around you", "Colleagues write to your Inbox during a task, and five Tech Labs put you on the systems the office runs."],
  ["A record you keep", "Finished work builds your CV, your badges and, at 100%, a certificate anyone can verify."],
];
const H2 = "text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500";

/** Shown once, straight after paying: what was bought, how the 12 weeks run and what the work is (owner, 7 Dec 2026:
 *  the bare "You're in" card read as an empty page). Wider than the sign-in column it sits in. */
function Enrolled() {
  return (
    <div data-enrolled className="relative left-1/2 w-[min(760px,calc(100vw-3rem))] -translate-x-1/2 space-y-4">
      <section className={`${CARD} sm:flex sm:items-center sm:justify-between sm:gap-8`}>
        <div>
          <p className="text-[12px] font-medium text-emerald-700">Payment received</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">You are enrolled in GRC 101</h1>
          <p className="mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-slate-600">
            For 12 weeks you are the ISMS implementer at one organisation&apos;s office. You take it from a first gap check to
            certification readiness against ISO/IEC 27001:2022.
          </p>
        </div>
        <Link href="/app" className={`${BTN} sm:mt-0 sm:w-auto sm:shrink-0 sm:px-6`}>Open GRC 101</Link>
      </section>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["12", "weeks"], ["25", "tasks"], ["93", "Annex A controls"], ["5", "Tech Labs"]].map(([n, l]) => (
          <div key={l} className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200/70">
            <dd className="text-[20px] font-semibold tabular-nums tracking-tight text-slate-900">{n}</dd>
            <dt className="text-[12px] text-slate-500">{l}</dt>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className={CARD}>
          <h2 className={H2}>How the 12 weeks run</h2>
          <ol className="mt-4 space-y-4 border-l border-slate-200 pl-4">
            {WEEKS.map(([when, name, what]) => (
              <li key={when} className="relative">
                <span aria-hidden className="absolute -left-[21px] top-[5px] h-2 w-2 rounded-full bg-indigo-600 ring-4 ring-white" />
                <p className="text-[13px] font-semibold text-slate-900">{name} <span className="font-normal text-slate-500">· {when}</span></p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">{what}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className={CARD}>
          <h2 className={H2}>The five kinds of GRC work</h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600">Every task you do is one of these. A GRC role is all five, on repeat.</p>
          <dl className="mt-4 space-y-3.5">
            {WORK.map(([name, what], i) => (
              <div key={name} className="flex gap-3">
                <span aria-hidden className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold tabular-nums text-slate-600">{i + 1}</span>
                <div>
                  <dt className="text-[13px] font-semibold text-slate-900">{name}</dt>
                  <dd className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">{what}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className={CARD}>
        <h2 className={H2}>How the portal works</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {DESK.map(([name, what]) => (
            <div key={name}>
              <dt className="text-[13px] font-semibold text-slate-900">{name}</dt>
              <dd className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">{what}</dd>
            </div>
          ))}
        </dl>
        <Link href="/app" className={`${BTN} sm:mx-auto sm:w-auto sm:px-8`}>Open GRC 101</Link>
      </section>
    </div>
  );
}

/** Stripe sends the learner here before the webhook may have landed. With the session id Stripe put in the URL we ask
 *  the server to check that checkout with Stripe itself (POST /me/billing/confirm); without one, we only read
 *  GET /me/billing. Bounded either way. The URL proves nothing: the server reads the session from Stripe and checks it
 *  belongs to this account. */
export default function CheckoutSuccessPage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [phase, setPhase] = useState<"checking" | "confirmed" | "unconfirmed" | "unpaid">("checking");
  const run = useRef(0);

  const poll = useCallback(() => {
    const id = ++run.current;
    let attempts = 0;
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    const tick = async () => {
      let enrolled: boolean | null = null;
      let unpaid = false;
      try {
        if (sessionId) {
          const r = await billingApi.confirm(sessionId);
          enrolled = r.enrolled;
          unpaid = r.state === "unpaid" || r.state === "not_found";
        } else {
          enrolled = (await billingApi.get()).enrolled;
        }
      } catch { /* retried */ }
      if (id !== run.current) return;
      const d = pollDecision(enrolled, ++attempts, unpaid);
      if (d === "again") setTimeout(tick, POLL_INTERVAL_MS);
      else if (d === "confirmed") { await refreshUser(); if (id === run.current) setPhase("confirmed"); }
      else setPhase(d);
    };
    void tick();
  }, [refreshUser]);

  const ready = !loading && !!user;
  useEffect(() => {
    if (!loading && !user) router.replace("/signin?next=/checkout/success");
  }, [loading, user, router]);
  useEffect(() => {
    if (!ready) return;
    poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, read at cleanup time on purpose: it cancels the running poll
    return () => { run.current++; };
  }, [ready, poll]);

  if (!ready) return <SkeletonForm fields={3} />;

  if (phase === "confirmed") return <Enrolled />;
  if (phase === "unpaid") {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">No payment for this checkout</h1>
        <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
          Stripe has no completed payment for this checkout on your account, so nothing was charged. You can start the checkout again.
          If money has left your account, write to <a className="underline" href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a> and we will sort it out.
        </p>
        <Link href="/checkout" className={BTN}>Back to checkout</Link>
      </div>
    );
  }
  if (phase === "unconfirmed") {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Your payment is still processing</h1>
        <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
          Some payment methods take a little longer to clear. GRC 101 opens as soon as it does, and you will not be charged twice.
          If it is still not open after ten minutes, write to <a className="underline" href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a>.
        </p>
        <button onClick={() => { setPhase("checking"); poll(); }} className={BTN}>Check again</button>
      </div>
    );
  }
  return (
    <div className={CARD} role="status">
      <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Confirming your payment…</h1>
      <p className="text-[13px] text-slate-500 mt-1.5">This takes a few seconds. Please keep this page open.</p>
    </div>
  );
}
