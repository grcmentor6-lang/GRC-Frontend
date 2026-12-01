import { api, ApiError, DESK_TIMEOUT_MS } from "../api";

/**
 * What a learner is told when a desk check (rows, decision, Inbox reply, Tech Lab part) fails, and the report the owner
 * gets. It used to be "Could not check. Try again." whatever happened, so a refused request (T6.2-7, 1 Dec 2026: answers
 * over the request's limit, a 422) read the same as a dropped connection, and nobody heard of it until a learner wrote in.
 */
export function checkFailure(e: unknown): string {
  if (!(e instanceof ApiError)) return "Could not reach the checking service. Check your connection, then try again. Your answers are kept.";
  if (e.status === 0) return `The checking service did not answer within ${DESK_TIMEOUT_MS / 1000} seconds; it may be starting up. Wait a minute, then try again. Your answers are kept.`;
  // The server's step order (services/step_results.check_refusal): "Complete step 3 of T5.1 first" says what to do.
  if (e.status === 409) return `${e.message}.`;
  if (e.status === 429) return `${e.message}. Wait a little, then try again.`;
  if (e.status === 401 || e.status === 403) return "Your session has ended. Sign in again, then try again. Your answers are kept.";
  return `The check was refused (error ${e.status}). The fault is ours, not your answers', and it has been reported. Try again later.`;
}

const told = new Set<string>();

/**
 * A failure the learner cannot fix (the server refused or broke, or never answered) goes to the owner through the in-app
 * feedback route (admin › Issues), once per check and kind of failure per page load. Its own failure is ignored.
 */
export function reportCheckFailure(e: unknown, what: string): void {
  if (!(e instanceof ApiError) || [401, 403, 409, 429].includes(e.status)) return;
  const key = `${what}|${e.status}`;
  if (told.has(key)) return;
  told.add(key);
  const why = e.status === 0 ? "no answer in time" : `${e.status}: ${e.message}`.slice(0, 600);
  const page = typeof location === "undefined" ? undefined : `${location.pathname}${location.hash}`.slice(0, 500);
  void api.post("/me/feedback", { note: `Automatic report from the desk: ${what} failed (${why}).`, page }).catch(() => {});
}
