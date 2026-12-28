"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** The header's links. On the home page the lit one follows the section in view (owner, 28 Dec 2026): the last linked
 *  section at or above the middle of the screen, "Home" before the first. An observer, no scroll listener. */
export function NavLinks({ links, active }: { links: [string, string][]; active?: string }) {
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
        for (const s of sections) {
          at = (s.id && hrefOf(s.id)) || at;
          if (s === hit.target) break;
        }
        setSeen(at);
      },
      { rootMargin: "-45% 0px -54.9% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [active, links]);
  const now = seen ?? active;
  return (
    <nav className="hidden lg:flex items-center gap-4 xl:gap-7 ml-4 mr-6">
      {links.map(([href, label]) => {
        const on = now === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? (href === active ? "page" : "location") : undefined}
            className={`focus-ring relative rounded-md px-1 py-1 text-[14.5px] xl:text-[15.5px] font-medium tracking-tight whitespace-nowrap no-underline transition-colors after:absolute after:inset-x-1 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-[#a9b4ff] after:origin-left after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:after:transition-none ${on ? "text-slate-900 after:scale-x-100" : "text-slate-600 hover:text-slate-900 after:scale-x-0"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
