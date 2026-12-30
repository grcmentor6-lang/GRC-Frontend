"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api } from "@/lib/api";
import { useCachedQuery } from "@/lib/use-query";

export type MentorSession = { n: number; opensOn: string; startsAt: string | null; joinUrl: string | null };
export type MentorSessionsData = { minutes: number; sessions: MentorSession[]; bookable: number | null; /** The learner's mentor, once they have booked a first session. */ mentor?: string | null };

const CHANGED = "grcmentor:mentor-sessions";

/**
 * The learner's three mentor sessions, one request shared by the Dashboard card, the bell and the desk banner.
 * `bookable` is the session that has opened (by date) and is not booked yet, or null. Off (undefined, no request)
 * for anyone the sessions are not switched on for.
 */
export function useMentorSessions() {
  const { user } = useAuth();
  const { data, mutate } = useCachedQuery<MentorSessionsData>(user?.mentorSessions ? "mentor-sessions" : null, () => api.get<MentorSessionsData>("/me/mentor-sessions"));
  // A booking made on the card reaches the bell and the banner at once, not on their next mount.
  useEffect(() => {
    const on = (e: Event) => mutate((e as CustomEvent<MentorSessionsData>).detail);
    window.addEventListener(CHANGED, on);
    return () => window.removeEventListener(CHANGED, on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- mutate is recreated each render and only writes
  return { data, set: (next: MentorSessionsData) => window.dispatchEvent(new CustomEvent(CHANGED, { detail: next })) };
}

/** The booked session that has not ended yet and starts within `days`, soonest first, or null. Pure. */
export function comingSession(data: MentorSessionsData | undefined, now: number, days: number): (MentorSession & { startsAt: string }) | null {
  const soon = (data?.sessions ?? [])
    .filter((s): s is MentorSession & { startsAt: string } => !!s.startsAt)
    .filter((s) => { const t = new Date(s.startsAt).getTime(); return t + data!.minutes * 60_000 > now && t - now <= days * 86_400_000; })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return soon[0] ?? null;
}

/** "Today, 3:00 PM", "Tomorrow, 3:00 PM" or "Tue 15 Dec, 3:00 PM", in the reader's own time zone. */
export function sessionWhen(iso: string, now: number): string {
  const d = new Date(iso), time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  return `${days === 0 ? "Today" : days === 1 ? "Tomorrow" : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}
