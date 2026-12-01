import { notFound } from "next/navigation";

import { MENTOR_CONSOLE_ENABLED } from "@/lib/flags";

// NEXT_PUBLIC_MENTOR_CONSOLE_ENABLED off (production's default): every /mentor route is a 404. The backend's
// MENTOR_CONSOLE_ENABLED removes the console's API as well, so nothing here is reachable by URL either.
export default function MentorLayout({ children }: { children: React.ReactNode }) {
  if (!MENTOR_CONSOLE_ENABLED) notFound();
  return children;
}
