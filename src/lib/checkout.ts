/**
 * Paying for GRC 101: the billing contract and the three small decisions around it. All pure, so
 * `checkout.test.ts` runs them without a browser. Access is only ever granted by the backend's webhook;
 * nothing here (or on the success page) can grant it, it can only read what the server says.
 *
 * Contract (backend app/api/billing.py): GET /me/billing, POST /me/billing/checkout -> {url}
 * (409 already enrolled, 503 payments not set up), 402 + X-Enrollment-Required on a gated route.
 */
import { api } from "./api";

export * from "./checkout-rules";

export interface BillingState {
  program: string;
  /** Which price the checkout will charge. */
  priceTier: "early" | "partner" | "standard";
  /** Early-bird seats still open, when priceTier is "early". */
  earlyLeft: number;
  /** The last day (YYYY-MM-DD) of the early-bird price, when it ends on a date instead of after a number of seats. */
  earlyUntil?: string | null;
  /** The partner university whose fee applies: their email is on its student list. */
  partner: string | null;
  paymentsRequired: boolean;
  enrolled: boolean;
  enrollment: { status: string; source: string; startedAt: string } | null;
  purchase: {
    status: string; // pending | paid | failed | refunded | disputed
    purchasedAt: string;
    amount: number; // minor units, tax included
    amountTax: number;
    currency: string;
    receiptUrl: string | null;
    refundedAt: string | null;
  } | null;
}

export const billingApi = {
  get: () => api.get<BillingState>("/me/billing"),
  startCheckout: () => api.post<{ url: string }>("/me/billing/checkout", { program: "grc101" }),
  /** Asks Stripe about this checkout (the success URL's session_id) and records it if paid. */
  confirm: (sessionId: string) =>
    api.post<{ state: "paid" | "pending" | "unpaid" | "not_found"; enrolled: boolean }>("/me/billing/confirm", { sessionId }),
};
