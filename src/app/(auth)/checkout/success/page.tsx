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

/** Stripe sends the learner here before the webhook may have landed. We only ask the server (GET /me/billing) until it
 *  says enrolled, for a bounded time; access is never granted from this page or its URL. */
export default function CheckoutSuccessPage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [phase, setPhase] = useState<"checking" | "confirmed" | "unconfirmed">("checking");
  const run = useRef(0);

  const poll = useCallback(() => {
    const id = ++run.current;
    let attempts = 0;
    const tick = async () => {
      let enrolled: boolean | null = null;
      try { enrolled = (await billingApi.get()).enrolled; } catch { /* retried */ }
      if (id !== run.current) return;
      const d = pollDecision(enrolled, ++attempts);
      if (d === "again") setTimeout(tick, POLL_INTERVAL_MS);
      else if (d === "confirmed") { await refreshUser(); if (id === run.current) setPhase("confirmed"); }
      else setPhase("unconfirmed");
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

  if (phase === "confirmed") {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">You&apos;re in</h1>
        <p className="text-[13px] text-slate-500 mt-1.5">Payment received. GRC 101 is open.</p>
        <Link href="/app" className={BTN}>Open GRC 101</Link>
      </div>
    );
  }
  if (phase === "unconfirmed") {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Payment received, still confirming</h1>
        <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
          Your bank has told Stripe, but it has not reached us yet. This usually clears within a few minutes. You have not been charged twice.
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
