"use client";
import { useEffect, useSyncExternalStore } from "react";

/** The task and step the learner has open on the desk, for "Report a problem" to send with the note (UX101 W9, G-07). */
export type Where = { task: string; step: number } | null;
let now: Where = null;
const subs = new Set<() => void>();
export function setWhere(w: Where) {
  if (now?.task === w?.task && now?.step === w?.step) return;
  now = w;
  subs.forEach((f) => f());
}
export const useWhere = (): Where => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => now, () => null);

/** The Tech Lab whose console is open, for the study assistant to send with a question, so "question 2" or "this tab"
 *  is read against that lab (backend services/tutor.py find_labs). The last one opened wins. */
let lab: string | null = null;
const labSubs = new Set<() => void>();
export function setOpenLab(id: string | null) {
  if (lab === id) return;
  lab = id;
  labSubs.forEach((f) => f());
}
export const useOpenLab = (): string | null => useSyncExternalStore((f) => (labSubs.add(f), () => void labSubs.delete(f)), () => lab, () => null);

/** A value the desk publishes for the AI mentor's panel, which sits outside the desk (AppShell). `set` ignores an equal
 *  value, so a component may publish on every render without waking every reader. */
function shared<T>() {
  let v: T | null = null;
  let seen = "null";
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set(next: T | null) {
      const j = JSON.stringify(next ?? null);
      if (j === seen) return;
      seen = j;
      v = next;
      subs.forEach((f) => f());
    },
    use: (): T | null => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => v, () => null),
    /** Calls `f` on every change; returns the unsubscribe. */
    sub: (f: () => void) => (subs.add(f), () => void subs.delete(f)),
  };
}

/** The finding question on screen (StudyWork) and the cell last clicked, sent with a question about that step. */
export type StudyFocus = { task: string; step: number; prompt: { id: string; ask: string; hint: string }; cell?: string };
export const studyFocus = shared<StudyFocus>();
/** The open step's register as drawn (RegisterWork): its column names and row labels label the learner's saved cells. */
export type SheetFocus = { task: string; step: number; code: string; cols: string[]; rows: string[] };
export const sheetFocus = shared<SheetFocus>();
/** "Ask the mentor why": open the panel on a new conversation with this question filled in (and the step pinned). */
export type MentorAsk = { text: string; task?: string; step?: number; at: number };
export const mentorAsk = shared<MentorAsk>();
export const askMentor = (a: Omit<MentorAsk, "at">) => mentorAsk.set({ ...a, at: Date.now() });
/** The place where the learner looks stuck (two wrong tries, or rows marked wrong): the corner button pulses three times
 *  and wears a dot, once per place, and never opens by itself (owner, 7 Dec 2026). Rendered beside "Ask the mentor why". */
export const mentorNudge = shared<string>();
export function MentorNudge({ id }: { id: string }) {
  useEffect(() => (mentorNudge.set(id), () => mentorNudge.set(null)), [id]);
  return null;
}

/** How the desk opens a source the mentor names (lib/desk/mentor-help.ts sourceTarget); null off the desk. */
export type DeskOpener = (t: import("./mentor-help").SourceTarget) => void;
let opener: DeskOpener | null = null;
const openerSubs = new Set<() => void>();
export function setDeskOpener(f: DeskOpener | null) {
  opener = f;
  openerSubs.forEach((s) => s());
}
export const useDeskOpener = (): DeskOpener | null => useSyncExternalStore((f) => (openerSubs.add(f), () => void openerSubs.delete(f)), () => opener, () => null);
