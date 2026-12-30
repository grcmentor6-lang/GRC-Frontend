import { NextResponse, type NextRequest } from "next/server";

import { WAITLIST_MODE } from "@/lib/flags";

// Next 16 renamed the `middleware` convention to `proxy`.
// Pre-launch, the only things the public may reach are the landing page and the waitlist form.
// Everything else — the app, signin, signup, tracks, cv — redirects to /waitlist.
// /verify/<id> stays open: an issued certificate's link and QR must work whatever the launch state.
// The legal pages are public in every launch state: a waitlist form that collects data must link its privacy notice.
const PUBLIC_PATHS = new Set(["/", "/waitlist", "/team", "/privacy", "/terms", "/cookies", "/refunds"]);

// The mentor portal is staff tooling, not part of the public launch, so waitlist mode must not
// lock mentors out of it. Its own login guards it; the waitlist gate is about hiding the unlaunched learner product.
const STAFF_PREFIX = "/mentor";

/**
 * Course content (public/desk/: sample.json, docs/, labs/) is for a signed-in, entitled learner, or a mentor. The files stay in
 * public/ because the backend's catalogue and key scripts and tests read them by that path; this gate runs before the
 * filesystem routes (proxy docs, "Execution order"), so a request without a good token never reaches them.
 * The path is judged decoded, resolved and case-folded: the dev server (and a case-insensitive disk) serves /DESK/…,
 * /%64esk/…, /desk%2F… and /_next/static/..%2F..%2Fdesk/… as the same file.
 */
export function isCourseContent(pathname: string): boolean {
  let p: string;
  try {
    p = decodeURIComponent(pathname);
  } catch {
    return true; // malformed: refused rather than guessed at
  }
  // As a URL resolves it: backslashes are slashes and dot segments are walked, so /_next/static/../../desk/… is /desk/….
  // Leading slashes are one first, or "//desk/…" would read as a host named desk.
  return new URL(p.replace(/^[\\/]+/, "/"), "http://x").pathname.replace(/\/{2,}/g, "/").toLowerCase().startsWith("/desk/");
}

const API = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/$/, "");
const VERDICT_MS = 60_000;
// ponytail: per server instance, cleared whole at 5,000 tokens; a shared store if instances multiply.
const verdicts = new Map<string, { status: number; until: number }>();

/** 200 entitled, 401 not signed in (or the token is no longer good), 402 signed in but not enrolled, 503 the backend did not say. */
export async function verdictFor(auth: string | null, fetcher: typeof fetch = fetch): Promise<number> {
  if (!auth || !/^Bearer \S+$/.test(auth)) return 401;
  const hit = verdicts.get(auth);
  if (hit && hit.until > Date.now()) return hit.status;
  let status = 503;
  const ask = (path: string) => fetcher(`${API}${path}`, { headers: { Authorization: auth, Accept: "application/json" }, cache: "no-store" });
  try {
    const r = await ask("/me");
    if (r.status === 401 || r.status === 403) {
      // Not a learner's token. A mentor reads their mentees' work against the same content (lib/mentor.ts).
      const m = await ask("/mentor/me");
      status = m.ok ? 200 : m.status >= 500 ? 503 : 401;
    } else if (r.ok) {
      // The same rule as lib/entitlement.isEntitled, on the backend's own (snake_case) body.
      const u = (await r.json()) as { enrolled?: unknown; free_access?: unknown };
      status = (typeof u.enrolled === "boolean" ? u.enrolled : !!u.free_access) ? 200 : 402;
    }
  } catch {
    /* unreachable backend: 503, not remembered */
  }
  if (status !== 503) {
    if (verdicts.size >= 5000) verdicts.clear();
    verdicts.set(auth, { status, until: Date.now() + VERDICT_MS });
  }
  return status;
}

const REFUSED: Record<number, string> = {
  401: "Sign in to read the course content.",
  402: "Course content is for enrolled learners.",
  503: "Could not confirm your sign-in. Try again in a minute.",
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isCourseContent(pathname)) {
    const status = await verdictFor(request.headers.get("authorization"));
    if (status !== 200) {
      return NextResponse.json({ detail: REFUSED[status] }, { status, headers: { "Cache-Control": "no-store", Vary: "Authorization" } });
    }
    const res = NextResponse.next();
    // One learner's copy: never kept by a shared cache (Vercel's edge, a proxy) for the next caller.
    res.headers.set("Cache-Control", "private, no-cache");
    res.headers.set("Vary", "Authorization");
    return res;
  }

  // Static assets (favicon, images, robots.txt) keep loading on the landing page.
  if (!WAITLIST_MODE || /\.[\w]+$/.test(pathname)) return NextResponse.next();
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();
  if (pathname === STAFF_PREFIX || pathname.startsWith(`${STAFF_PREFIX}/`)) return NextResponse.next();
  if (pathname.startsWith("/verify/")) return NextResponse.next();

  return NextResponse.redirect(new URL("/waitlist", request.url));
}

export const config = {
  // Every path, Next's own build output included: excluding /_next/static let /_next/static/..%2F..%2Fdesk/sample.json
  // through to the file (dev server, 1 Dec 2026). The check above is a string test, so the cost per asset is small.
  matcher: ["/(.*)"],
};
