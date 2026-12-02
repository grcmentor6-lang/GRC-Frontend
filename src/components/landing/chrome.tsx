import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/primitives";
import { WAITLIST_MODE } from "@/lib/flags";
import { CONTACT, LEGAL_LINKS, companyLine } from "@/lib/legal";
import { PARTNER } from "@/lib/internship";

// Shared marketing chrome: the sticky nav and the site footer, used by the landing page and the
// legal pages. Section links are absolute (/#tracks) so they work from any page.

// Pre-launch the app isn't reachable, so every CTA points at the waitlist instead of signup.
export const CTA_HREF = WAITLIST_MODE ? "/waitlist" : "/signup";

const NAV_LINKS: [string, string][] = [
  ["/#industries", "Industries"],
  ["/#program", "Program"],
  ["/#internship", "Internship"],
  ["/#tracks", "Tracks"],
  ["/#faq", "FAQ"],
];

/** Site-wide, above the nav: what finishing GRC 101 leads to. Scrolls away; the nav under it is what sticks. */
function Announcement() {
  return (
    <div className="bg-[#1e1b3a] text-white">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[13.5px] tracking-tight">
        <span className="inline-flex items-center gap-2">
          <Icon name="briefcase" size={15} className="shrink-0 text-amber-300" />
          <span><strong className="font-semibold text-amber-300">Finish GRC 101, start your internship.</strong>{" "}<span className="hidden sm:inline text-indigo-100/90">Mentees who complete the track are placed as GRC Interns at {PARTNER.name}.</span></span>
        </span>
        <Link href="/#internship" className="focus-ring rounded-md px-1 inline-flex items-center gap-1 font-semibold text-indigo-200 no-underline hover:text-white transition-colors">
          See how it works <Icon name="arrowRight" size={13} />
        </Link>
      </div>
    </div>
  );
}

export function Nav({ active }: { active?: string }) {
  return (
    <>
    <Announcement />
    <header className="sticky top-0 z-50 bg-[#FAFAF7]/80 backdrop-blur-xl border-b border-slate-200">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 h-[72px] md:h-20 flex items-center justify-between">
        <Logo large />
        <nav className="hidden md:flex items-center gap-8 lg:gap-9">
          {NAV_LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className={`focus-ring rounded-md px-1 py-1 text-[15.5px] tracking-tight no-underline transition-colors ${
                active === href
                  ? "font-semibold text-slate-900"
                  : "font-medium text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
              {href === "/#internship" && (
                <span className="ml-1.5 align-[2px] rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-bold text-amber-800 ring-1 ring-amber-300/80">New</span>
              )}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3.5">
          {/* No mentor entry point on the public site: mentors go to /mentor directly. */}
          {!WAITLIST_MODE && (
            <Link href="/signin" className="focus-ring rounded-md px-1 py-1 text-[15.5px] font-medium text-slate-600 hover:text-slate-900 tracking-tight no-underline">
              Sign in
            </Link>
          )}
          <Link href={CTA_HREF} className="focus-ring inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-[15px] font-semibold tracking-tight no-underline hover:bg-indigo-700 active:scale-[0.98] transition-[background-color,transform] shadow-[0_6px_18px_-6px_rgba(79,70,229,0.65)]">
            {WAITLIST_MODE ? "Enrol now" : "Get started"} <Icon name="arrowRight" size={16} />
          </Link>
        </div>
      </div>
    </header>
    </>
  );
}

export function SiteFooter() {
  // null href = not launched yet, rendered as plain text rather than a dead link
  const cols: [string, [string, string | null][]][] = [
    // Pre-launch, the track pages and auth routes are unreachable — don't link into a redirect.
    ["Programme", [["GRC 101", WAITLIST_MODE ? null : "/tracks/grc-101"], ["GRC 301 (coming soon)", null], ["GRC 501 (coming soon)", null]]],
    ["Explore", [["Industries", "/#industries"], ["How it works", "/#how"], ["Internship", "/#internship"], ["Tracks", "/#tracks"], ["FAQ", "/#faq"]]],
    WAITLIST_MODE
      ? ["Access", [["Enrol now", "/waitlist"], ["Universities", "/waitlist"]]]
      : ["Account", [["Sign in", "/signin"], ["Create account", "/signup"]]],
    ["Partner", [[PARTNER.site, PARTNER.url]]],
  ];
  return (
    <footer className="bg-[#FAFAF7] border-t border-slate-200">
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-3 text-[12.5px] text-slate-500 leading-relaxed tracking-tight max-w-[220px]">
            Hands-on governance, risk and compliance mentorship, followed by an internship at {PARTNER.name}.
          </p>
        </div>
        {cols.map(([title, items]) => (
          <div key={title}>
            <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-500">{title}</div>
            <div className="mt-3 flex flex-col gap-2">
              {items.map(([l, h]) =>
                h?.startsWith("http") ? (
                  <a key={l} href={h} target="_blank" rel="noopener" className="focus-ring rounded-md px-1 py-0.5 inline-flex items-center gap-1 text-[13px] text-slate-600 hover:text-indigo-600 tracking-tight no-underline transition-colors">
                    {l} <Icon name="arrowUpRight" size={12} />
                  </a>
                ) : h ? (
                  <Link key={l} href={h} className="focus-ring rounded-md px-1 py-0.5 text-[13px] text-slate-600 hover:text-indigo-600 tracking-tight no-underline transition-colors">
                    {l}
                  </Link>
                ) : (
                  <span key={l} className="px-1 py-0.5 text-[13px] text-slate-400 tracking-tight">{l}</span>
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
