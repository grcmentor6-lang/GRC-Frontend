/** Pure rules around paying for GRC 101 (no imports, so lib/api.ts and the tests can use them). See checkout.ts. */

export function formatMoney(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

/** A 402 from a gated course route sends the learner to /checkout, except from the checkout pages themselves
 *  (that would loop). The header is the contract, but a browser can only read it when the backend lists it in
 *  Access-Control-Expose-Headers, so the backend's own message is accepted too. */
export function shouldSendToCheckout(status: number, enrollmentHeader: string | null, message: string, pathname: string): boolean {
  if (status !== 402) return false;
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return false;
  return !!enrollmentHeader || /not enrolled/i.test(message);
}

/** Stripe returns before the webhook may have landed: ask a bounded number of times, then stop calmly. */
export const POLL_INTERVAL_MS = 2500;
export const POLL_MAX_ATTEMPTS = 12; // about 30 seconds

export type PollDecision = "confirmed" | "again" | "unconfirmed" | "unpaid";

/** `attempts` = how many answers we have had so far, including this one. `enrolled` null = the call failed.
 *  `unpaid` = Stripe says this checkout was never paid (or is not theirs): stop at once, there is nothing to wait for. */
export function pollDecision(enrolled: boolean | null, attempts: number, unpaid = false): PollDecision {
  if (enrolled) return "confirmed";
  if (unpaid) return "unpaid";
  return attempts >= POLL_MAX_ATTEMPTS ? "unconfirmed" : "again";
}

/** Only follow a same-site path after sign-in; anything else (an absolute or protocol-relative URL) is ignored. */
export function safeNext(raw: string | null | undefined): string | null {
  return raw && /^\/(?![/\\])/.test(raw) ? raw : null;
}
