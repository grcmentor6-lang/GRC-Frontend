"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/primitives";
import { WAITLIST_MODE } from "@/lib/flags";
import { CTA_HREF } from "./chrome";
import css from "./landing.module.css";

// The landing page's own bar: deep indigo, like the hero under it. It marks the section being read, and a thin line along its
// lower edge shows how far down the page you are (CSS scroll timeline, landing.module.css: no scroll listener).

const WRAP = "mx-auto w-full max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] px-6";
// "#…" entries are sections of this page; the rest are pages of their own.
const LINKS: [string, string][] = [
  ["/features", "Features"],
  ["#industries", "Industries"],
  ["#program", "Program"],
  ["#tracks", "Tracks"],
  ["#faq", "FAQ"],
  ["/universities", "Universities"],
  ["/team", "Team"],
];

export function LandingNav() {
  const [here, setHere] = useState("");

  useEffect(() => {
    // every section with an id is watched, so the mark clears over the ones the bar has no link for
    const io = new IntersectionObserver(
      (entries) => { for (const e of entries) if (e.isIntersecting) setHere(e.target.id); },
      { rootMargin: "-45% 0px -55% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <header className={css.bar}>
      <div className={`${WRAP} flex h-[72px] items-center justify-between gap-4 md:h-20`}>
        <Logo light large />
        <nav aria-label="Site" className="hidden items-center gap-5 lg:flex xl:gap-8">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href.startsWith("#") ? `/${href}` : href} aria-current={href === `#${here}` ? "location" : undefined} className={css.navlink}>{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          {!WAITLIST_MODE && <Link href="/signin" className={`${css.navlink} max-sm:hidden`}>Sign in</Link>}
          <Link href={CTA_HREF} className={`${css.cta} !h-11 !px-5 !text-[15px]`}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</Link>
        </div>
      </div>
      <span aria-hidden className={css.progress} />
    </header>
  );
}
