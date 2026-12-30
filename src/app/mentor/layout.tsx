import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentor portal | grcmentor", robots: { index: false } };

/** The mentor portal (lib/mentor.ts). Signing in is its own: a learner's account does not open it, nor the reverse. */
export default function MentorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
