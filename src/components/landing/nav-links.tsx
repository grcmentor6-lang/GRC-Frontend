"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SignedOut } from "./account-cta";
import s from "./site.module.css";

/** The header's links. On the home page the lit one follows the section in view (owner, 28 Dec 2026): the last linked
 *  section at or above the middle of the screen, "Home" before the first. An observer, no scroll listener. */
export function NavLinks({ links, active, signIn }: { links: [string, string][]; active?: string; /** Also in the phone's menu, where the bar has no room for it. */ signIn?: boolean }) {
  const [seen, setSeen] = useState<string>();
  useEffect(() => {
    if (active !== "/") return;
    const sections = [...document.querySelectorAll("section")];
    const hrefOf = (id: string) => links.find(([h]) => h === `/#${id}` || h === `/${id}`)?.[0];
    const io = new IntersectionObserver(
      (es) => {
        const hit = es.find((e) => e.isIntersecting);
        if (!hit) return;
        let at = "/";
        for (const x of sections) {
          at = (x.id && hrefOf(x.id)) || at;
          if (x === hit.target) break;
        }
        setSeen(at);
      },
      { rootMargin: "-45% 0px -54.9% 0px" },
    );
    sections.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [active, links]);
  const now = seen ?? active;
  const menu = useRef<HTMLDivElement>(null);
  const current = (href: string) => (now === href ? (href === active ? "page" as const : "location" as const) : undefined);
  return (
    <>
      <nav aria-label="Main" className="hidden items-center gap-4 lg:flex xl:gap-[22px]">
        {links.map(([href, label]) => <Link key={href} href={href} aria-current={current(href)} className={s.nav}>{label}</Link>)}
      </nav>
      {/* Below that width: the browser's own popover, so Escape and a tap outside close it. */}
      <button type="button" popoverTarget="site-menu" className={`${s.btn} ${s.quiet} ${s.small} lg:!hidden`}>Menu</button>
      <div id="site-menu" popover="auto" ref={menu} className={s.menu}>
        <nav aria-label="Main">
          {links.map(([href, label]) => <Link key={href} href={href} aria-current={current(href)} onClick={() => menu.current!.hidePopover()}>{label}</Link>)}
          {signIn && <SignedOut><Link href="/signin">Sign in</Link></SignedOut>}
        </nav>
      </div>
    </>
  );
}
