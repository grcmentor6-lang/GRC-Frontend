/**
 * Every difference between testing and production is an environment variable read here, never a code difference
 * between branches. NEXT_PUBLIC_* values are fixed at build time, so a production build is made with the production
 * environment (web/.env.production.example). Unset, each switch keeps today's behaviour outside production and takes
 * the safe value when NEXT_PUBLIC_APP_ENV=production. next.config.ts refuses to build production with a test
 * shortcut on. The backend enforces each switch on its own side too: hiding a page here is never the protection.
 */
export const APP_ENV = process.env.NEXT_PUBLIC_APP_ENV ?? "production";
export const IS_PRODUCTION = APP_ENV === "production";

/** "1" on, "0" off, unset: on outside production and off in production. */
function onUnlessProduction(v: string | undefined): boolean {
  return v === "1" ? true : v === "0" ? false : !IS_PRODUCTION;
}

/**
 * Pre-launch switch. With NEXT_PUBLIC_WAITLIST_MODE=1 the site serves only the landing page
 * and /waitlist — every other route redirects (see ../proxy.ts) and the landing CTAs point at
 * the waitlist instead of signup. Unset it and the full app comes back; nothing else changes.
 */
export const WAITLIST_MODE = process.env.NEXT_PUBLIC_WAITLIST_MODE === "1";

/**
 * "Sign in with LinkedIn" verification on the waitlist / reviewer forms. Set to "1" ONLY once the
 * backend LinkedIn env vars are configured — otherwise the button appears but /waitlist/linkedin/start
 * 404s. See src/lib/linkedin-verify.ts.
 */
export const LINKEDIN_ENABLED = process.env.NEXT_PUBLIC_LINKEDIN_ENABLED === "1";

/**
 * The human mentor console (/mentor/*). Off, those routes 404 (app/mentor/layout.tsx); the backend's
 * MENTOR_CONSOLE_ENABLED takes its API away.
 */
export const MENTOR_CONSOLE_ENABLED = onUnlessProduction(process.env.NEXT_PUBLIC_MENTOR_CONSOLE_ENABLED);

/**
 * TESTING ONLY. Every week of the Working Desk open for every mentee, not only admins (2026-10-20, by request, for
 * testing). Unset = on outside production, off in production; "0" restores the weekly release (week n opens
 * 7·(n−1) days after the mentee's start).
 */
export const ALL_WEEKS_OPEN = onUnlessProduction(process.env.NEXT_PUBLIC_ALL_WEEKS_OPEN);

/**
 * The access code field on signup. Unset = shown outside production (testing is invite-only), hidden in production
 * (open signup). "1" shows it in production too: only with the backend's SIGNUP_ACCESS_CODE set.
 */
export const SIGNUP_CODE = onUnlessProduction(process.env.NEXT_PUBLIC_SIGNUP_CODE);

/**
 * TESTING ONLY. Every knowledge check and exam open regardless of the week's submissions. Off since 12 Nov 2026
 * (owner: "enable the locking now"). The backend's KC_ALL_OPEN must say the same, since the server enforces the rule.
 */
export const KC_ALL_OPEN = process.env.NEXT_PUBLIC_KC_ALL_OPEN === "1";

/**
 * Whether the desk's order is lifted for this account (owner, 12 Nov 2026): every task and step opens whatever came
 * before it, and every knowledge check whatever was submitted. The server decides (backend DESK_OPEN_FOR, served as
 * `deskOpen` on GET /me), so no address ships in this bundle. Everyone else works in order (lib/desk/locks.ts).
 */
export const deskOpenFor = (user: { deskOpen?: boolean } | null | undefined) => !!user?.deskOpen;
