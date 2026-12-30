/**
 * The mentor portal (/mentor; owner, 31 Dec 2026): a mentor signs in with an emailed code and reads what the learners
 * whose sessions they take have submitted (backend api/mentor.py). It only reads. Its token is its own, under its own
 * key, so a mentor and a learner can be signed in side by side in one browser; it has no refresh and lasts a working day.
 */
import { api, ApiError, type RequestOptions } from "./api";
import { loadDesk, startOf, type Desk } from "./desk/model";
import { deepMap, setDeskIdentity, toLearner, type DeskIdentity } from "./desk/names";
import { readDocsAs } from "./desk/docs";
import { readOldNames } from "./desk/old-names";
import { resetOldWork } from "./desk/li-reset";
import { EMPTY, withServerRecord, type ServerRecord } from "./desk/progress-sync";
import type { Progress } from "./desk/progress";
import type { ScoreBreakdown } from "./desk-record";
import type { Scores } from "./desk/badges";

const KEY = "grc_mentor_token";

export interface Mentor { name: string; initials: string; email: string }
export interface MenteeSession { n: number; startsAt: string; joinUrl: string | null }
export interface Mentee {
  id: string; name: string; startDate: string | null; assignedAt: string;
  tasksSubmitted: number; tasksTotal: number; stepsDone: number; stepsTotal: number;
  lastWorkedAt: string | null; sessions: MenteeSession[];
}
type RecordTask = ServerRecord["tasks"][number] & { releasedScore: number | null; scoreBreakdown?: ScoreBreakdown | null };
interface Work { minutes: number; mentee: Mentee; identity: DeskIdentity; data: string | null; record: Omit<ServerRecord, "tasks"> & { tasks: RecordTask[]; knowledgeChecks?: MenteeTest[] } }

export const mentorToken = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const setMentorToken = (t: string | null) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));
const opts = (): RequestOptions => ({ token: mentorToken() ?? "none", noRefresh: true });

export const mentorApi = {
  requestCode: (email: string) => api.post<{ message: string }>("/mentor/code", { email }, { noAuth: true }),
  login: (email: string, code: string) => api.post<{ accessToken: string; mentor: Mentor }>("/mentor/login", { email, code }, { noAuth: true }),
  me: () => api.get<Mentor>("/mentor/me", opts()),
  mentees: () => api.get<{ minutes: number; mentees: Mentee[] }>("/mentor/mentees", opts()),
};

/** A knowledge check or exam: its best result, never its questions. */
export interface MenteeTest { id: string; title: string; week: number; passMark: number | null; attempts: number; attemptsAllowed: number; bestScore: number | null; passed: boolean | null }
export interface MenteeWork { minutes: number; mentee: Mentee; /** Their names, start date and option letters: what the desk draws in (identity.ts DeskIdentityOf). */ identity: DeskIdentity; desk: Desk; progress: Progress; start: Date; scores: Scores; breakdowns: Record<string, ScoreBreakdown>; tests: MenteeTest[] }

/** One mentee's work, read the way their own desk reads it: the names they see, their dates, and what counts as done
 *  and submitted taken from the server's record, never from the saved document. */
export async function menteeWork(id: string): Promise<MenteeWork> {
  const { minutes, mentee, identity: theirs, data, record } = await api.get<Work>(`/mentor/mentees/${encodeURIComponent(id)}`, opts());
  // Before the content loads: loadDesk copies it in the current identity's names and dates.
  const identity = mentee.startDate ? { ...theirs, start: mentee.startDate.slice(0, 10) } : theirs;
  setDeskIdentity(identity);
  readDocsAs(opts().token);
  const desk = await loadDesk(opts().token);
  const saved = { ...EMPTY, ...readOldNames(data ? JSON.parse(data) : {}) } as Progress;
  const handed = record.tasks.filter((t) => t.submittedAt);
  return {
    minutes, mentee, identity, desk, start: startOf(mentee.startDate),
    progress: resetOldWork(withServerRecord(saved, record)),
    tests: record.knowledgeChecks ?? [],
    scores: Object.fromEntries(handed.map((t) => [t.taskId, t.releasedScore])),
    breakdowns: Object.fromEntries(handed.filter((t) => t.scoreBreakdown).map((t) => [t.taskId, deepMap(t.scoreBreakdown!, toLearner)])),
  };
}

/** The session not yet over, soonest first: what a mentor needs next. Null when none is booked. */
export function nextSession(sessions: MenteeSession[], minutes: number, now: number): MenteeSession | null {
  return sessions.filter((s) => Date.parse(s.startsAt) + minutes * 60_000 > now).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0] ?? null;
}

/** Mentees with a session coming up first, soonest at the top; the rest as the server sends them, newest first. */
export function inOrder(mentees: Mentee[], minutes: number, now: number): Mentee[] {
  const at = (m: Mentee) => { const s = nextSession(m.sessions, minutes, now); return s ? Date.parse(s.startsAt) : Infinity; };
  return [...mentees].sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
}

/** The programme week a mentee is in by date, 1 to 12; null before they start or once the twelve weeks are over. */
export function weekNow(startDate: string | null, now: number): number | null {
  if (!startDate) return null;
  const n = Math.floor((new Date(now).setHours(0, 0, 0, 0) - startOf(startDate).getTime()) / 604_800_000 + 1e-6) + 1;
  return n >= 1 && n <= 12 ? n : null;
}

export const isAuthError = (e: unknown) => e instanceof ApiError && (e.status === 401 || e.status === 403);
