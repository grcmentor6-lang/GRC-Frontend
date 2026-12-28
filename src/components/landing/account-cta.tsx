"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { getAccessToken, onTokenChange } from "@/lib/token";
import { WAITLIST_MODE } from "@/lib/flags";

// The public pages' calls to action. A visitor who is still signed in in this browser (a token is stored) gets
// "Open my dashboard" in place of Sign in and the sign-up button. The server cannot see the token, so the first paint
// is the signed-out one and this swaps after hydration. An expired token still shows the dashboard link: /app sends
// that visitor to sign in, which is what the old Sign in link did.
const subscribe = (cb: () => void) => { const off = onTokenChange(cb); return () => { off(); }; };
export const useSignedIn = () => useSyncExternalStore(subscribe, () => !WAITLIST_MODE && !!getAccessToken(), () => false);

/** A sign-up call to action that becomes "Open my dashboard" for a signed-in visitor. `children` is the signed-out label. */
export function AccountLink({ href, className, children, icon, short }: { href: string; className: string; children: ReactNode; icon?: ReactNode; /** In the header: "Dashboard" on a phone, where the full label does not fit. */ short?: boolean }) {
  const signedIn = useSignedIn();
  return <Link href={signedIn ? "/app" : href} className={className}>{!signedIn ? children : short ? <><span className="max-sm:hidden">Open my dashboard</span><span className="sm:hidden">Dashboard</span></> : "Open my dashboard"} {icon}</Link>;
}

/** Renders its children only for a visitor who is not signed in (the header's Sign in link). */
export function SignedOut({ children }: { children: ReactNode }) {
  return useSignedIn() ? null : <>{children}</>;
}
