"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api } from "@/lib/api";
import { useCachedQuery } from "@/lib/use-query";

export type MentorSession = { n: number; opensOn: string; startsAt: string | null; joinUrl: string | null };
export type MentorSessionsData = { minutes: number; sessions: MentorSession[]; bookable: number | null };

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
