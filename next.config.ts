import type { NextConfig } from "next";

// NEXT_PUBLIC_* values are baked into the bundle at build time, so a production build with a test shortcut or a
// development address cannot be fixed by a restart: refuse to build it at all (the backend refuses to start the same
// way). Every problem is listed at once. See .env.production.example.
function productionProblems(env: NodeJS.ProcessEnv): string[] {
  if ((env.NEXT_PUBLIC_APP_ENV ?? "production") !== "production") return [];
  const out: string[] = [];
  const api = env.NEXT_PUBLIC_API_BASE_URL ?? "";
  if (!api.startsWith("https://") || /localhost|127\.0\.0\.1|onrender\.com/.test(api)) {
    out.push(`NEXT_PUBLIC_API_BASE_URL must be the production https API origin; got "${api}".`);
  }
  if (!env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) out.push("NEXT_PUBLIC_RECAPTCHA_SITE_KEY is missing.");
  if (env.NEXT_PUBLIC_ALL_WEEKS_OPEN === "1") out.push("NEXT_PUBLIC_ALL_WEEKS_OPEN=1 is a testing shortcut.");
  if (env.NEXT_PUBLIC_KC_ALL_OPEN === "1") out.push("NEXT_PUBLIC_KC_ALL_OPEN=1 is a testing shortcut.");
  return out;
}

const problems = productionProblems(process.env);
if (problems.length) {
  throw new Error(`A production build (NEXT_PUBLIC_APP_ENV unset or "production"; testing sets it to "development") was refused:\n  - ${problems.join("\n  - ")}`);
}

// Content-Security-Policy, built from what the app loads: its own bundle and self-hosted fonts (next/font), the API
// origin, reCAPTCHA (script, frame, XHR), the landing page's Unsplash photos, and data:/blob: images (QR code, exported
// PNGs, screenshots). Stripe Checkout and LinkedIn are plain navigations/links, which CSP does not govern.
// 'unsafe-inline' for scripts is the price of a static policy: Next's bootstrap scripts are inline, and a nonce would
// force every page to render dynamically (see docs/01-app/02-guides/content-security-policy.md). 'unsafe-eval' and
// the dev server's websocket are development only and never reach a production build.
const isDev = process.env.NODE_ENV === "development";
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").origin;
  } catch {
    return "";
  }
})();
// Browser error reports go to the Sentry DSN's host when one is set (lib/report-error.ts).
const sentryOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SENTRY_DSN ?? "").origin;
  } catch {
    return "";
  }
})();
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://www.gstatic.com https://www.google.com",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${sentryOrigin} https://www.google.com/recaptcha/${isDev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Only beside an https API: against a local http one (next start on a laptop) it would rewrite every API call.
  ...(!isDev && apiOrigin.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  // Enforced (7 Dec 2026: the public pages, the signup form with reCAPTCHA and the signed-in desk were loaded under it
  // with no violation). CSP_REPORT_ONLY=1 at build time turns it back to reporting only, should a page break.
  { key: process.env.CSP_REPORT_ONLY === "1" ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // The new desk was briefly served at /desk; it is the Working Desk now. The #T5.1 fragment survives the redirect.
  async redirects() {
    return [
      // Stripe's cancel_url (backend services/billing.checkout_params) is /checkout?cancelled=1.
      { source: "/checkout", has: [{ type: "query", key: "cancelled" }], destination: "/checkout/cancel", permanent: false },
      { source: "/desk", destination: "/app/desk", permanent: false },
      // Both are sections of the home page now (owner, 28 Dec 2026); links already shared still work.
      { source: "/features", destination: "/#features", permanent: false },
      { source: "/universities", destination: "/#universities", permanent: false },
      // My Learnings gave way to My Submissions in the menu (2026-10-15).
      { source: "/app/learnings", destination: "/app/submissions", permanent: false },
    ];
  },
};

export default nextConfig;
