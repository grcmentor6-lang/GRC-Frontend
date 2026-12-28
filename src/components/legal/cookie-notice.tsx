"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { COOKIE_NOTICE_KEY, COOKIE_NOTICE_VERSION } from "@/lib/legal";

// A notice, not a consent wall: every cookie and storage item is strictly necessary (see /cookies). If an
// analytics or ad cookie is ever added, this must become accept / reject before that cookie is set.

const noop = () => () => {};
const seen = () => {
  try {
    return localStorage.getItem(COOKIE_NOTICE_KEY) === COOKIE_NOTICE_VERSION;
  } catch {
    return false; // storage blocked: show the notice; OK still hides it for this page view
  }
};

export function CookieNotice() {
  // Server render and first paint say "seen", so the notice never flashes for people who already dismissed it.
  const already = useSyncExternalStore(noop, seen, () => true);
  const [closed, setClosed] = useState(false);
  if (already || closed) return null;

  const ok = () => {
    try {
      localStorage.setItem(COOKIE_NOTICE_KEY, COOKIE_NOTICE_VERSION);
    } catch {}
    setClosed(true);
  };

  return (
    // Bottom-left and narrow, so on a phone it sits under the page's content rather than over the hero CTA,
    // and on desktop it stays clear of the app's bottom-right help buttons.
    // On a phone inside the platform those buttons and the desk's toolbar own the bottom, so it goes under the top bar.
    <div
      data-paper /* drawn dark already: the platform theme leaves it alone */
      role="region"
      aria-label="Cookie notice"
      className="fixed bottom-3 left-3 right-3 max-sm:in-data-theme:top-[76px] max-sm:in-data-theme:bottom-auto sm:right-auto sm:max-w-[400px] z-[60] flex items-center gap-3 rounded-2xl bg-[#161f47] px-4 py-3 shadow-[0_18px_44px_-14px_rgba(7,11,26,0.7)] ring-1 ring-[#44528f] print:hidden transition-[opacity,transform] duration-[260ms] ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0 starting:translate-y-3 motion-reduce:transition-none"
    >
      <p className="text-[13.5px] leading-snug text-[#c9d4f3]">
        We use only strictly necessary cookies, to sign you in and keep the site secure. No tracking or ads.{" "}
        <Link href="/cookies" className="font-medium text-white underline underline-offset-2">
          Cookie Policy
        </Link>
      </p>
      <button
        type="button"
        onClick={ok}
        className="focus-ring shrink-0 h-9 rounded-[12px] bg-[#a79bff] px-4 text-[13px] font-semibold text-[#070b1a] transition-[background-color,transform] duration-150 hover:bg-[#c9c1ff] active:scale-[0.97]"
      >
        OK
      </button>
    </div>
  );
}
