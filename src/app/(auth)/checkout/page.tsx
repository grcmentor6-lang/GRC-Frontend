"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiError } from "@/lib/api";
import { billingApi, formatMoney, type BillingState } from "@/lib/checkout";
import { CURRENT_PLAN, FOUNDATION_PRICE, EARLY_PRICE, FOUNDATION_PRICE_CAPTION, PARTNER_PRICE } from "@/lib/billing";
import { CONTACT } from "@/lib/legal";
import { SkeletonForm } from "@/components/ui/skeleton";
import { Icon } from "@/components/ui/icon";

const CARD = "bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_-24px_rgba(15,23,42,0.18)] p-7";
const BTN = "focus-ring mt-5 h-10 w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[13px] font-medium tracking-tight transition-colors flex items-center justify-center gap-2 no-underline";

/**
 * Where an account lands when it has no seat on the course. With payments on (backend `payments_required`) it buys
 * GRC 101 on Stripe's hosted Checkout: we never see a card. With payments off it is the free-beta-is-full page.
 * What the server says (GET /me/billing) decides, not a frontend flag.
 */
export default function CheckoutPage() {
  const { user, loading, signOut, refreshUser } = useAuth();
  const router = useRouter();
  const [billing, setBilling] = useState<BillingState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !loading && !!user && user.isProfileComplete;

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/signin?next=/checkout");
    else if (!user.isProfileComplete) router.replace("/complete-profile");
  }, [loading, user, router]);

  useEffect(() => {
    if (!ready) return;
    let off = false;
    billingApi.get().then(
      (b) => { if (!off) { setBilling(b); if (b.enrolled) refreshUser().then(() => router.replace("/app")); } },
      () => { if (!off) setLoadError(true); },
    );
    return () => { off = true; };
  }, [ready, router, refreshUser]);

  if (!ready || (!billing && !loadError) || billing?.enrolled) return <SkeletonForm fields={4} />;

  const buy = async () => {
    setError(null);
    setBusy(true);
    try {
      const { url } = await billingApi.startCheckout();
      window.location.assign(url); // Stripe's page; this one stays "busy" until the browser leaves
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { await refreshUser(); router.replace("/app"); return; }
      setError(e instanceof ApiError && e.status === 503
        ? "Payments are not switched on yet. Nothing was charged. Please try again later."
        : "We could not start the payment. Nothing was charged. Please try again.");
      setBusy(false);
    }
  };

  const signOutLink = (
    <button onClick={() => signOut("/signin")} className="mt-4 w-full text-center text-[12.5px] text-slate-400 hover:text-slate-600">Sign out</button>
  );

  if (loadError || !billing) {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">We could not load your account</h1>
        <p className="text-[13px] text-slate-500 mt-1.5">Please check your connection and try again.</p>
        <button onClick={() => window.location.reload()} className={BTN}>Try again</button>
        {signOutLink}
      </div>
    );
  }

  if (!billing.paymentsRequired) {
    return (
      <div className={CARD}>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">The free beta is full</h1>
        <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
          Every seat on {CURRENT_PLAN.programCode} {CURRENT_PLAN.name} has been taken. Your account is safe and opens the moment a seat is yours.
        </p>
        <p className="mt-4 text-[12.5px] text-slate-600 leading-relaxed">
          Join the list and we&apos;ll email <span className="font-medium text-slate-800">{user!.email}</span> when the next intake opens. Nothing to pay.
        </p>
        <Link href="/waitlist" className={BTN}>Join the list <Icon name="arrowRight" size={15} /></Link>
        {signOutLink}
      </div>
    );
  }

  const p = billing.purchase;
  const price = { early: EARLY_PRICE, partner: PARTNER_PRICE, standard: FOUNDATION_PRICE }[billing.priceTier] ?? FOUNDATION_PRICE;
  return (
    <div className={CARD}>
      <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Start {CURRENT_PLAN.programCode}</h1>
      <p className="text-[13px] text-slate-500 mt-1">{CURRENT_PLAN.blurb}</p>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-[30px] font-semibold tracking-tight text-slate-900">{price}</span>
        <span className="text-[12px] text-slate-500">USD · {FOUNDATION_PRICE_CAPTION}</span>
      </div>
      {billing.priceTier === "early" && (
        <p data-tier="early" className="mt-1.5 text-[12.5px] text-emerald-700">
          {billing.earlyUntil
            ? `Early-bird price until ${new Date(`${billing.earlyUntil}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.`
            : `Early-bird price: ${billing.earlyLeft} of the first 10 places left.`}{" "}
          The standard price is {FOUNDATION_PRICE}.
        </p>
      )}
      {billing.priceTier === "partner" && (
        <p data-tier="partner" className="mt-1.5 text-[12.5px] text-indigo-700">Partner fee through {billing.partner}. The standard price is {FOUNDATION_PRICE}.</p>
      )}
      <ul className="mt-4 space-y-2">
        {CURRENT_PLAN.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-[12.5px] text-slate-600">
            <Icon name="check" size={14} strokeWidth={2.5} className="text-emerald-500 shrink-0 mt-px" />{f}
          </li>
        ))}
      </ul>
      {p?.status === "pending" && (
        <p role="status" className="mt-4 text-[12.5px] text-amber-800 bg-amber-50 ring-1 ring-amber-100 rounded-lg px-3 py-2">
          A payment of {formatMoney(p.amount, p.currency)} is still being confirmed by your bank. Access opens when it clears.
        </p>
      )}
      {p && (p.status === "refunded" || p.status === "disputed" || p.status === "failed") && (
        <p role="status" className="mt-4 text-[12.5px] text-slate-700 bg-slate-50 ring-1 ring-slate-200 rounded-lg px-3 py-2">
          Your earlier payment is marked {p.status}. You can buy again below, or write to {CONTACT.support}.
        </p>
      )}
      {error && <div role="alert" className="mt-4 text-[12.5px] text-rose-700 bg-rose-50 ring-1 ring-rose-100 rounded-lg px-3 py-2">{error}</div>}
      <button onClick={buy} disabled={busy} className={BTN}>
        {busy ? "Opening secure checkout…" : <>Pay {price} securely<Icon name="arrowRight" size={15} /></>}
      </button>
      <p className="mt-3 text-[11.5px] text-slate-400 text-center">Payment is taken on Stripe&apos;s own page. We never see your card. <Link href="/refunds" className="underline">Refunds</Link></p>
      {signOutLink}
    </div>
  );
}
