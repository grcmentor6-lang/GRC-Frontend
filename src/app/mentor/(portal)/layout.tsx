"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TOPBAR_NAV_ID } from "@/components/app/app-shell";
import { Logo } from "@/components/ui/primitives";
import { LoadFailed, Loading } from "@/components/mentor/parts";
import { isAuthError, mentorApi, mentorToken, setMentorToken, type Mentor } from "@/lib/mentor";

/** The signed-in frame: who is signed in, and the way out. Pages draw nothing until the server has said who this is. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!mentorToken()) return router.replace("/mentor/login");
    mentorApi.me().then(setMentor, (e) => {
      if (!isAuthError(e)) return setFailed(true);
      setMentorToken(null);
      router.replace("/mentor/login");
    });
  }, [router]);
  const signOut = () => { setMentorToken(null); router.replace("/mentor/login"); };

  return (
    <div className="min-h-dvh bg-[#F7F8FC]">
      <header className="sticky top-0 z-40 border-b border-[#E3E6EE] bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-6">
          <Logo />
          <Link href="/mentor" className="focus-ring rounded-md border-l border-[#DDE1E8] pl-3 text-[14px] font-medium text-[#3F4757] no-underline hover:text-[#111827] max-sm:hidden">Mentor portal</Link>
          {/* A mentee's dashboards, where their own header has them (dash-strip.tsx). */}
          <div id={TOPBAR_NAV_ID} className="flex min-w-0 flex-1 empty:hidden" />
          {mentor && (
            <div className="ml-auto flex min-w-0 items-center gap-3 sm:gap-4">
              <span title={mentor.email} className="truncate text-[14px] text-[#3F4757] max-sm:hidden">{mentor.name}</span>
              <button type="button" onClick={signOut} className="focus-ring h-9 shrink-0 rounded-md border border-[#DDE1E8] bg-white px-3 text-[13.5px] font-medium text-[#3F4757] transition-colors hover:bg-[#F7F8FA]">Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 sm:py-6">
        {mentor ? children : failed ? <LoadFailed what="The mentor portal" /> : <Loading />}
      </main>
    </div>
  );
}
