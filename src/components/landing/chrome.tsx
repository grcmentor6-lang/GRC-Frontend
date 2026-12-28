import Link from "next/link";
import { AccountLink, SignedOut } from "@/components/landing/account-cta";
import { NavLinks } from "@/components/landing/nav-links";
import m from "@/components/landing/site-motion.module.css";
import s from "@/components/landing/site.module.css";
import { Logo } from "@/components/ui/primitives";
import { WAITLIST_MODE } from "@/lib/flags";
import { CONTACT, LEGAL_LINKS, companyLine } from "@/lib/legal";

// Shared marketing chrome: the sticky nav and the site footer, used by the landing page and the
// legal pages. Section links are absolute (/#tracks) so they work from any page.

// Pre-launch the app isn't reachable, so every CTA points at the waitlist instead of signup.
export const CTA_HREF = WAITLIST_MODE ? "/waitlist" : "/signup";

// "/#…" links scroll the landing page (from another page they load it, then scroll); "/", "/features", "/universities" and
// "/team" are pages of their own. All are <Link>s, so moving between pages never reloads the site (a plain <a> did:
// Features → Industries flashed a blank page before scrolling).
const NAV_LINKS: [string, string][] = [
  ["/", "Home"],
  ["/features", "Features"],
  ["/#industries", "Industries"],
  ["/#program", "Program"],
  ["/#tracks", "Tracks"],
  ["/#faq", "FAQ"],
  ["/universities", "Universities"],
  ["/team", "Team"],
];

/** `cta` replaces the sign-up button, for a page with its own call to action (/universities). `over`: the page's first
 *  section runs up behind the bar, so the bar is clear until the page moves. */
export function Nav({ active, cta, over }: { active?: string; cta?: { href: string; label: string }; over?: boolean }) {
  return (
    <header className={`night !bg-transparent ${s.bar} ${over ? s.over : ""}`}>
      <div className="relative mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-[clamp(20px,5vw,80px)]">
        <Logo large />
        <div className="flex items-center gap-4 xl:gap-6">
          <NavLinks links={NAV_LINKS} active={active} signIn={!WAITLIST_MODE && !cta} />
          {/* No mentor entry point on the public site: mentors go to /mentor directly. */}
          {!WAITLIST_MODE && !cta && (
            <SignedOut><Link href="/signin" className={s.signin}>Sign in</Link></SignedOut>
          )}
          {cta
            ? <Link href={cta.href} className={`${s.btn} ${s.light} ${s.small}`}>{cta.label}</Link>
            : <AccountLink href={CTA_HREF} className={`${s.btn} ${s.light} ${s.small}`}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</AccountLink>}
        </div>
      </div>
      <span aria-hidden className={m.progress} />
    </header>
  );
}

export function SiteFooter() {
  // null href = not launched yet, rendered as plain text rather than a dead link
  const cols: [string, [string, string | null][]][] = [
    // Pre-launch, the track pages and auth routes are unreachable: don't link into a redirect.
    ["Programme", [["GRC 101", WAITLIST_MODE ? null : "/tracks/grc-101"], ["GRC 301, coming soon", null], ["GRC 501, coming soon", null]]],
    ["Explore", [["Features", "/features"], ["Industries", "/#industries"], ["How it works", "/#program"], ["Tracks", "/#tracks"], ["FAQ", "/#faq"], ["Universities", "/universities"], ["Team", "/team"]]],
    WAITLIST_MODE
      ? ["Access", [["Enrol now", "/waitlist"]]]
      : ["Account", [["Sign in", "/signin"], ["Create account", "/signup"]]],
  ];
  return (
    <footer className={`night !bg-[#050815] ${s.foot}`}>
      <div className="mx-auto max-w-[1280px] px-[clamp(20px,5vw,80px)] pb-8 pt-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Logo />
            <p className="mt-2.5 max-w-[260px]">Hands-on governance, risk and compliance practice on real tasks, checked automatically.</p>
          </div>
          {cols.map(([title, items]) => (
            <div key={title}>
              <div className="font-semibold text-white">{title}</div>
              <div className="mt-2 flex flex-col items-start">
                {items.map(([l, h]) => h ? <Link key={l} href={h} className={s.item}>{l}</Link> : <span key={l} className={s.item}>{l}</span>)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-3.5 border-t border-[#343860] pt-6">
          <div>© 2026 GRC Mentor. All rights reserved. {companyLine()}</div>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-[22px]">
            {LEGAL_LINKS.map(([l, h]) => <Link key={h} href={h} className={s.item}>{l}</Link>)}
            <a href={`mailto:${CONTACT.support}`} className={s.item}>Contact</a>
            <a href={`mailto:${CONTACT.partners}`} className={s.item}>Partnerships</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
