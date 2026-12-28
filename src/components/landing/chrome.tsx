import Link from "next/link";
import { AccountLink, SignedOut } from "@/components/landing/account-cta";
import m from "@/components/landing/site-motion.module.css";
import { Icon } from "@/components/ui/icon";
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

/** `cta` replaces the sign-up button, for a page with its own call to action (/universities). */
export function Nav({ active, cta }: { active?: string; cta?: { href: string; label: string } }) {
  return (
    <header className="sticky top-0 z-50 bg-[#FAFAF7]/80 backdrop-blur-xl border-b border-slate-200">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 h-[72px] md:h-20 flex items-center justify-between">
        <Logo large />
        <nav className="hidden lg:flex items-center gap-4 xl:gap-7 ml-4 mr-6">
          {NAV_LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`focus-ring rounded-md px-1 py-1 text-[14.5px] xl:text-[15.5px] tracking-tight whitespace-nowrap no-underline transition-colors ${
                active === href
                  ? "font-semibold text-slate-900"
                  : "font-medium text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3.5 lg:pl-6 lg:border-l lg:border-slate-200">
          {/* No mentor entry point on the public site: mentors go to /mentor directly. */}
          {!WAITLIST_MODE && !cta && (
            <SignedOut>
            <Link href="/signin" className="focus-ring rounded-md px-1 py-1 text-[15.5px] font-medium text-slate-600 hover:text-slate-900 tracking-tight no-underline">
              Sign in
            </Link>
            </SignedOut>
          )}
          {cta ? (
            <Link href={cta.href} className={`${m.press} focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[15px] font-semibold tracking-tight whitespace-nowrap no-underline hover:bg-indigo-700 active:scale-[0.98] transition-[background-color,transform] shadow-[0_6px_18px_-6px_rgba(79,70,229,0.65)]`}>{cta.label} <Icon name="arrowRight" size={16} /></Link>
          ) : (
            <AccountLink href={CTA_HREF} className={`${m.press} focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[15px] font-semibold tracking-tight whitespace-nowrap no-underline hover:bg-indigo-700 active:scale-[0.98] transition-[background-color,transform] shadow-[0_6px_18px_-6px_rgba(79,70,229,0.65)]`} icon={<Icon name="arrowRight" size={16} />}>{WAITLIST_MODE ? "Enrol now" : "Get started"}</AccountLink>
          )}
        </div>
      </div>
      <span aria-hidden className={m.progress} />
    </header>
  );
}

export function SiteFooter() {
  // null href = not launched yet, rendered as plain text rather than a dead link
  const cols: [string, [string, string | null][]][] = [
    // Pre-launch, the track pages and auth routes are unreachable — don't link into a redirect.
    ["Programme", [["GRC 101", WAITLIST_MODE ? null : "/tracks/grc-101"], ["GRC 301 — coming soon", null], ["GRC 501 — coming soon", null]]],
    ["Explore", [["Features", "/features"], ["Industries", "/#industries"], ["How it works", "/#program"], ["Tracks", "/#tracks"], ["FAQ", "/#faq"], ["Universities", "/universities"], ["Team", "/team"]]],
    WAITLIST_MODE
      ? ["Access", [["Enrol now", "/waitlist"]]]
      : ["Account", [["Sign in", "/signin"], ["Create account", "/signup"]]],
  ];
  return (
    <footer className="bg-[#FAFAF7] border-t border-slate-200">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-3 text-[12.5px] text-slate-500 leading-relaxed tracking-tight max-w-[220px]">
            Hands-on governance, risk and compliance practice on real tasks, checked automatically.
          </p>
        </div>
        {cols.map(([title, items]) => (
          <div key={title}>
            <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-500">{title}</div>
            <div className="mt-3 flex flex-col gap-2">
              {items.map(([l, h]) =>
                h ? (
                  <Link key={l} href={h} className="focus-ring rounded-md px-1 py-0.5 text-[13px] text-slate-600 hover:text-indigo-600 tracking-tight no-underline transition-colors">
                    {l}
                  </Link>
                ) : (
                  <span key={l} className="px-1 py-0.5 text-[13px] text-slate-500 tracking-tight">{l}</span>
                )
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200">
        <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-3">
          <div className="text-[12px] text-slate-500 leading-relaxed">
            <span>© 2026 GRC Mentor · All rights reserved.</span>{" "}
            <span>{companyLine()}</span>
          </div>
          <nav aria-label="Legal" className="flex items-center flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-500">
            {LEGAL_LINKS.map(([l, h]) => (
              <Link key={h} href={h} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">{l}</Link>
            ))}
            <a href={`mailto:${CONTACT.support}`} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">Contact</a>
            <a href={`mailto:${CONTACT.partners}`} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">Partnerships</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
