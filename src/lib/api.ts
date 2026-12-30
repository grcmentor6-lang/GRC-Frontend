/**
 * Thin typed client for the FastAPI backend.
 * - Converts request bodies camelCase -> snake_case, responses snake_case -> camelCase.
 * - Sends credentials (so the httpOnly refresh cookie flows) and attaches the access token.
 * - On a 401 it tries a single silent refresh via the registered handler, then retries once.
 * - Throws ApiError on non-2xx so callers can branch on status.
 *
 * The backend (http://localhost:8000) owns auth + domain. See ../docs/ARCHITECTURE.md.
 */
import { camelToSnake, snakeToCamel } from "./case";
import { getAccessToken } from "./token";
import { shouldSendToCheckout } from "./checkout-rules";
import { deepMap, toCanon, toLearner } from "./desk/names";

/** A desk check (row, decision, message, lab, knowledge check) that has not answered in this long is given up on, so a stalled
 *  connection ends in a message and a way forward instead of a button that says "Checking…" for ever. */
export const DESK_TIMEOUT_MS = 15_000;
const DESK_CHECKS = /^\/me\/desk\/(decision|rows|message|lab|complete|kc\/[A-Z0-9-]+(?:\/(?:start|picks))?)(\?|$)/;

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions {
  /** Explicit bearer token; falls back to the stored access token. */
  token?: string;
  /** Skip attaching any auth token (e.g. public auth endpoints). */
  noAuth?: boolean;
  /** Don't attempt the refresh-and-retry dance on 401. */
  noRefresh?: boolean;
  query?: Record<string, string | number | boolean | undefined>;
  init?: RequestInit;
}

/** Registered by the auth layer to avoid a circular import. Returns true if a new token was obtained. */
let refreshHandler: (() => Promise<boolean>) | null = null;
export function setRefreshHandler(fn: (() => Promise<boolean>) | null): void {
  refreshHandler = fn;
  inflightRefresh = null;
}

let inflightRefresh: Promise<boolean> | null = null;

/**
 * Refresh at most once at a time. A screen like the Working Desk fires several requests together;
 * when the access token expires they all 401 at once. Letting each one POST /auth/refresh rotates
 * the same cookie N times — the first rotation revokes it, so the rest present a revoked token and
 * the backend's reuse detection revokes the whole family, hard-logging the learner out mid-session.
 * Sharing one promise means one rotation and one new token that every waiting caller retries with.
 *
 * ponytail: per-tab only — two open tabs can still race. Needs a short server-side grace window on
 * the just-rotated token if that ever shows up in practice.
 */
export function refreshOnce(): Promise<boolean> {
  if (!refreshHandler) return Promise.resolve(false);
  if (!inflightRefresh) {
    inflightRefresh = refreshHandler().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

/** Turn a backend error body into a readable string. FastAPI 422 `detail` is an array of {loc,msg,type}. */
function extractErrorMessage(parsed: unknown, res: Response): string {
  const fallback = res.statusText || `Request failed (${res.status})`;
  if (!parsed || typeof parsed !== "object") return fallback;
  const detail = (parsed as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((e) => (e && typeof e === "object" && "msg" in e ? String((e as { msg: unknown }).msg) : null))
      .filter(Boolean);
    if (msgs.length) return msgs.join("; ");
  }
  if (detail && typeof detail === "object" && "msg" in detail) return String((detail as { msg: unknown }).msg);
  const message = (parsed as { message?: unknown }).message;
  if (typeof message === "string") return message;
  // The rate limiter's own body: {"error": "Rate limit exceeded: 120 per 1 hour"}.
  const error = (parsed as { error?: unknown }).error;
  if (typeof error === "string") return error;
  return fallback;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path.startsWith("/") ? path : `/${path}`, BASE_URL);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function rawRequest(
  method: string,
  path: string,
  body: unknown,
  opts: RequestOptions,
): Promise<Response> {
  const headers = new Headers(opts.init?.headers);
  headers.set("Accept", "application/json");

  const token = opts.noAuth ? undefined : (opts.token ?? getAccessToken() ?? undefined);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let payload: BodyInit | undefined;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(camelToSnake(body));
  }

  return fetch(buildUrl(path, opts.query), {
    credentials: "include",
    // Belt to the server's no-store braces: these URLs are identical for every account, so a
    // cache entry stored before that header existed would still be served to the next account
    // signing in on this browser. Bypassing the cache here retires those entries without asking
    // anyone to hard-refresh.
    cache: "no-store",
    ...opts.init,
    method,
    headers,
    body: payload,
  });
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  opts: RequestOptions = {},
): Promise<T> {
  // The learner's desk shows their own organisation names and mentee ID; the server's keys use the canonical ones
  // (lib/desk/names.ts). Only the checking endpoints carry names: picks out in canonical, feedback back in theirs.
  const named = DESK_CHECKS.test(path);
  if (named) body = deepMap(body, toCanon);
  // The server judges a check or a completion on the steps already recorded (409 "Complete step 3 of T5.1 first"), so
  // they leave in the order the learner made them: a step marked complete lands before the next step's check is posted.
  if (named && method === "POST") return inDeskOrder(() => timed<T>(method, path, body, opts, named));
  return timed<T>(method, path, body, opts, named);
}

let deskOrder: Promise<unknown> = Promise.resolve();
/** One desk check or completion at a time, in the order issued; each has its own time limit, so none holds the rest for ever. */
function inDeskOrder<T>(fn: () => Promise<T>): Promise<T> {
  const run = deskOrder.then(fn, fn);
  deskOrder = run.catch(() => {});
  return run;
}

async function timed<T>(method: string, path: string, body: unknown, opts: RequestOptions, named: boolean): Promise<T> {
  const timeout = named && !opts.init?.signal ? new AbortController() : null;
  const timer = timeout ? setTimeout(() => timeout.abort(), DESK_TIMEOUT_MS) : null;
  if (timeout) opts = { ...opts, init: { ...opts.init, signal: timeout.signal } };
  try {
    return await send<T>(method, path, body, opts, named);
  } catch (e) {
    if (timeout?.signal.aborted) throw new ApiError(0, `The service did not answer within ${DESK_TIMEOUT_MS / 1000} seconds.`);
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function send<T>(method: string, path: string, body: unknown, opts: RequestOptions, named: boolean): Promise<T> {
  let res = await rawRequest(method, path, body, opts);

  // FastAPI's HTTPBearer returns 403 when the header is missing and 401 when a token is
  // present but invalid/expired — treat both as "try a silent refresh, then retry once".
  const isAuthFailure = res.status === 401 || res.status === 403;
  if (isAuthFailure && !opts.noRefresh && !opts.noAuth && refreshHandler) {
    const refreshed = await refreshOnce();
    if (refreshed) res = await rawRequest(method, path, body, { ...opts, noRefresh: true });
  }

  const text = await res.text();
  // A proxy's HTML error page is not JSON: a failed status still says what it was.
  let parsed: unknown;
  try {
    parsed = text ? snakeToCamel(JSON.parse(text)) : undefined;
  } catch (e) {
    if (res.ok) throw e;
  }

  if (!res.ok) {
    const message = extractErrorMessage(parsed, res);
    // Not enrolled (payments on): go and buy. The call still fails for its caller; the page is leaving anyway.
    if (typeof window !== "undefined" && shouldSendToCheckout(res.status, res.headers.get("X-Enrollment-Required"), message, window.location.pathname)) {
      window.location.assign("/checkout");
    }
    throw new ApiError(res.status, message, parsed);
  }

  return (named ? deepMap(parsed, toLearner) : parsed) as T;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>("POST", path, body, opts),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>("PATCH", path, body, opts),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>("PUT", path, body, opts),
  delete: <T>(path: string, opts?: RequestOptions) =>
    request<T>("DELETE", path, undefined, opts),
  /** A file the server sends as it is (no case conversion, e.g. GET /me/export): the session's token and the same
   *  one silent refresh as every other call. */
  download: async (path: string): Promise<Blob> => {
    let res = await rawRequest("GET", path, undefined, {});
    if ((res.status === 401 || res.status === 403) && refreshHandler && (await refreshOnce())) {
      res = await rawRequest("GET", path, undefined, { noRefresh: true });
    }
    if (!res.ok) throw new ApiError(res.status, `The download failed (${res.status}). Please try again.`);
    return res.blob();
  },
  /** Course content on this site (/desk/…): src/proxy.ts serves it only to a signed-in, entitled caller, so it goes with
   *  the session's token and the same one silent refresh. "no-cache": revalidated on every load, so a rebuilt file reaches
   *  testers at once (the files are not fingerprinted). `own`: another session's token (a mentor's), which has no refresh. */
  content: async (path: string, own?: string): Promise<Response> => {
    const get = () => {
      const token = own ?? getAccessToken();
      // 30 s for the whole file (the desk's is under 1 MB): a stalled connection ends as a failed load, which the
      // screen can say, and not as a skeleton for ever.
      return fetch(path, { cache: "no-cache", headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(30_000) });
    };
    // 503 is the content guard saying it could not reach the backend to check the learner (src/proxy.ts), and a thrown
    // fetch is the network: both pass. Tried three times, a second apart, before the screen is told it failed
    // (tester report, 3 Dec 2026: a Tech Lab said "could not load" until the page was refreshed).
    const tryGet = async (): Promise<Response> => {
      for (let i = 0; ; i++) {
        const r = await get().catch(() => null);
        if (r && r.status !== 503) return r;
        if (i === 2) return r ?? new Response(null, { status: 503 });
        await new Promise((ok) => setTimeout(ok, 1000 * (i + 1)));
      }
    };
    let res = await tryGet();
    if (res.status === 401 && !own && refreshHandler && (await refreshOnce())) res = await tryGet();
    return res;
  },
};

