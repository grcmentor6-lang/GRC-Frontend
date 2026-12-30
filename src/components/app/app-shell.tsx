"use client";

import { Fragment, useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/components/auth/auth-provider";
import { DASH_NAV, initialsOf } from "./nav";
import { WelcomeTour, startWelcomeTour } from "./welcome-tour";
import { UpNext } from "./up-next";
import { ThemeToggle } from "./theme";
import { StudyAssistant } from "./study-assistant";
import { BadgeRevealWatcher } from "@/components/badges/badge-reveal";
import { OrgInfoButton } from "@/components/desk/org-drawer";
import { useDeskIdentity } from "@/lib/desk/identity";
import { DropdownPanel, useDismiss } from "@/components/ui/motion";
import { useDeskRecord, recordCounts } from "@/lib/desk-record";
import { certificateApi } from "@/lib/certificate";
import { LEGAL_LINKS } from "@/lib/legal";
import { display } from "@/components/landing/display-font";
import { nextStep, planOf } from "@/lib/desk-plan";
import { ALL_WEEKS_OPEN } from "@/lib/flags";

// The frame is light and recedes: a cool surface one step under the page sheet, ink labels, the brand indigo for where you are
// (docs/site-redesign/PLAN.md). The work surface leads; the only dark object on a screen is the page's own band.
const iconBtn = "stage-press focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--frame-dim)] hover:bg-[var(--frame-hover)] hover:text-[var(--frame-ink)] md:h-9 md:w-9";

/** The wordmark. Inside the app it goes to the Dashboard, not the public site. */
function Wordmark({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
  return (
    <Link href="/app" onClick={onClick} aria-label="grcmentor, dashboard" className={`focus-ring flex items-baseline rounded-md px-2 text-[18px] font-semibold tracking-[-0.02em] text-[var(--frame-ink)] no-underline lg:text-[23px] ${className}`}>
      grc<span className="text-indigo-600">mentor</span>
      <span aria-hidden className="ml-[3px] h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
    </Link>
  );
}

function DashSidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  closeMobile,
}: {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  closeMobile: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));
  // Labels are hidden only on desktop when collapsed; the mobile drawer is always full width.
  const hideWhenCollapsed = collapsed ? "md:hidden" : "";
  // The certificate is a goal, not a closed door: its item reads like the others and carries how far along it is.
  const [cert, setCert] = useState<{ issued: boolean; done: number; total: number } | null>(null);
  useEffect(() => {
    let live = true;
    certificateApi.mine().then((c) => live && setCert({ issued: c.status === "issued", done: c.tasksDone, total: c.tasksTotal })).catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <aside
      aria-label="Sidebar"
      className={[
        "frame flex flex-col print:hidden",
        // Mobile: an off-canvas drawer that slides in over the content.
        "fixed inset-y-0 left-0 z-50 w-[272px] transition-transform duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        mobileOpen ? "translate-x-0 shadow-[0_24px_60px_-20px_rgba(30,27,75,0.5)]" : "-translate-x-full max-md:invisible",
        // Desktop: part of the flex flow, collapsible, never translated. The width snaps: nothing in the page waits on it.
        "md:static md:z-auto md:h-full md:shrink-0 md:translate-x-0 md:shadow-none md:transition-none",
        collapsed ? "md:w-[68px]" : "md:w-[252px] 2xl:w-[276px]",
      ].join(" ")}
    >
      <div className={`flex h-16 shrink-0 items-center gap-2 lg:h-[72px] ${collapsed ? "px-3 md:justify-center md:px-0" : "px-3"}`}>
        <Wordmark onClick={closeMobile} className={`mr-auto ${hideWhenCollapsed}`} />
        <button onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar" aria-expanded={!collapsed} title={collapsed ? "Open the menu" : "Fold the menu"} className={`${iconBtn} hidden md:flex`}>
          <Icon name="menu" size={18} />
        </button>
        <button onClick={closeMobile} aria-label="Close menu" className={`${iconBtn} md:hidden`}>
          <Icon name="x" size={18} />
        </button>
      </div>
      <nav data-tour="nav" aria-label="Main" className={`flex min-h-0 flex-1 flex-col justify-between gap-0.5 overflow-y-auto pb-3 pt-1 ${collapsed ? "px-3 md:px-2.5" : "px-3"}`}>
        {DASH_NAV.map((item) => {
          const active = isActive(item.href);
          const goal = item.id === "certificate" && cert && (cert.issued || cert.total > 0) ? cert : null;
          return (
            <Fragment key={item.id}>
              {item.group && (
                <>
                  <p className={`m-0 shrink-0 px-2.5 pb-1 pt-3 text-[13px] font-medium text-[var(--frame-muted)] md:[@media(min-height:760px)]:text-[15px] ${hideWhenCollapsed}`}>{item.group}</p>
                  {collapsed && <hr className="mx-1 my-1.5 hidden shrink-0 border-[var(--frame-hair)] md:block" />}
                </>
              )}
              <Link
                href={item.href}
                onClick={closeMobile}
                data-tour={`nav-${item.id}`}
                aria-current={active ? "page" : undefined}
                title={item.soon ? `${item.label}, coming soon` : goal ? `${item.label}: ${goal.issued ? "issued" : `${goal.done} of ${goal.total} tasks submitted`}` : item.label}
                /* The items share the menu's full height: never under 44px (36px with a mouse, then the menu scrolls), never over 76px. */
                className={`stage-press focus-ring relative flex max-h-[76px] min-h-11 flex-1 shrink-0 items-center gap-3.5 rounded-lg px-3 text-[16px] no-underline md:min-h-9 md:[@media(min-height:760px)]:text-[19px] ${collapsed ? "md:justify-center md:px-0" : ""} ${
                  active ? "bg-[var(--frame-active)] font-medium text-[var(--frame-ink)]" : "text-[var(--frame-dim)] hover:bg-[var(--frame-hover)] hover:text-[var(--frame-ink)]"
                }`}
              >
                {/* Where you are: the mark the landing page's bar puts under its current section, turned on its side. */}
                {active && <span aria-hidden className="absolute -left-3 top-1/2 h-1/2 w-[3px] -translate-y-1/2 rounded-r-full bg-[var(--accent)] md:-left-2.5" />}
                <Icon name={item.icon} size={21} strokeWidth={1.7} className={`shrink-0 md:[@media(min-height:760px)]:h-[26px] md:[@media(min-height:760px)]:w-[26px] ${active ? "text-indigo-600" : ""}`} />
                <span className={`min-w-0 flex-1 truncate ${hideWhenCollapsed}`}>{item.label}</span>
                {goal && (
                  <span className={`ml-auto shrink-0 rounded-md px-1.5 text-[12px] font-medium leading-5 tabular-nums ${goal.issued ? "bg-emerald-600 text-white" : "bg-white text-[var(--frame-ink)]"} ${hideWhenCollapsed}`}>
                    {goal.issued ? "Issued" : `${goal.done}/${goal.total}`}
                    {!goal.issued && <span className="sr-only"> tasks submitted</span>}
                  </span>
                )}
                {item.badge && <span className={`ml-auto shrink-0 rounded-md bg-white px-1.5 font-mono text-[12px] font-medium text-[var(--frame-ink)] ${hideWhenCollapsed}`}>{item.badge}</span>}
              </Link>
            </Fragment>
          );
        })}
      </nav>
    </aside>
  );
}

function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useDismiss(ref, open, useCallback(() => setOpen(false), []));

  const initials = initialsOf(user?.firstName, user?.lastName, user?.email);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";

  const onSignOut = () => signOut("/");

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-haspopup="true"
        aria-expanded={open}
        className={`stage-press focus-ring flex h-11 items-center gap-2 rounded-lg px-1.5 lg:h-12 lg:gap-2.5 ${open ? "bg-[var(--frame-active)]" : "hover:bg-[var(--frame-hover)]"}`}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--stage)] text-[12px] font-semibold text-white lg:h-10 lg:w-10 lg:text-[14px]">
          {initials}
        </div>
        <div className="hidden lg:block text-left leading-tight">
          <div className="max-w-[150px] truncate text-[15px] font-medium text-[var(--frame-ink)]">{user?.firstName || "Account"}</div>
          <div className="text-[13px] text-[var(--frame-muted)]">{user?.role === "admin" ? "Admin" : "Mentee"}</div>
        </div>
        <Icon name="chevronDown" size={14} className={`text-[var(--frame-muted)] transition-transform duration-150 max-lg:hidden ${open ? "rotate-180" : ""}`} />
      </button>

      <DropdownPanel open={open} className="absolute right-0 mt-2 w-[284px]">
          <div className="flex items-center gap-3 border-b border-slate-100 p-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--stage)] text-[15px] font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-slate-900 tracking-tight truncate">{name}</div>
              <div className="text-[11.5px] text-slate-500 truncate">{user?.email}</div>
            </div>
          </div>
          <div className="p-1.5">
            <Link
              href="/app/guide"
              onClick={() => setOpen(false)}
              className="focus-ring group w-full h-10 px-2.5 rounded-lg flex items-center gap-2.5 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 transition-colors no-underline"
            >
              <Icon name="help" size={17} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
              <span className="text-[13px] tracking-tight">User Guide</span>
              <Icon name="chevronRight" size={14} className="ml-auto text-slate-300 group-hover:text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <button
              onClick={() => {
                setOpen(false);
                startWelcomeTour();
              }}
              className="focus-ring group w-full h-10 px-2.5 rounded-lg flex items-center gap-2.5 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Icon name="play" size={17} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
              <span className="text-[13px] tracking-tight">Replay the tour</span>
            </button>
            <Link
              href="/app/settings"
              onClick={() => setOpen(false)}
              className="focus-ring group w-full h-10 px-2.5 rounded-lg flex items-center gap-2.5 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 transition-colors no-underline"
            >
              <Icon name="settings" size={17} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
              <span className="text-[13px] tracking-tight">Account Settings</span>
              <Icon name="chevronRight" size={14} className="ml-auto text-slate-300 group-hover:text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="p-1.5 border-t border-slate-100">
            <button
              onClick={onSignOut}
              className="focus-ring w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <Icon name="logout" size={16} />
              <span className="text-[13px] font-medium tracking-tight">Sign out</span>
            </button>
          </div>
          <div className="px-4 py-2.5 border-t border-slate-100 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
            {LEGAL_LINKS.map(([l, h]) => (
              <Link key={h} href={h} onClick={() => setOpen(false)} className="focus-ring rounded no-underline hover:text-slate-800">{l}</Link>
            ))}
          </div>
      </DropdownPanel>
    </div>
  );
}

/**
 * The bar's organisation slot, filled by the Working Desk with its dock of organisation logos
 * (`OrgDock`). Empty everywhere else, and then it takes no width at all.
 */
export const TOPBAR_NAV_ID = "app-topbar-nav";

/**
 * The header's height, published as `--hdr-h` for anything that has to sit below it — the desk's
 * scroll height, the step screen's floating checklist, the briefing window's drop point. The bar
 * is one fixed row now, but it is measured rather than assumed so a change to it cannot quietly
 * leave those three a few pixels wrong; and written to the document element so a
 * `position: fixed` element in any subtree can read it.
 */
function useHeaderHeight(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty("--hdr-h", `${el.offsetHeight}px`),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}

/** The certificate's own mark: a rosette. */
const CertIcon = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <circle cx="12" cy="9" r="5.5" />
    <path d="m8.6 13.4-1.6 7.6 5-2.6 5 2.6-1.6-7.6" />
  </svg>
);

/**
 * A progress gauge: a ring notched at 25, 50 and 75%. 2πr with r=14 is 87.96, so the dash is the
 * fraction of that. The ring starts at twelve o'clock, so the notches sit at three, six and nine.
 */
function Gauge({ pct, size, stroke, children }: { pct: number; size: number; stroke: number; children: React.ReactNode }) {
  const id = useId();
  return (
    <span className="relative grid shrink-0 place-items-center">
      <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8b7cf8" />
            <stop offset="1" stopColor="#5b4fe9" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="14" fill="none" stroke="#e5e1ff" strokeWidth={stroke} />
        <circle
          cx="18" cy="18" r="14" fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${((pct / 100) * 87.96).toFixed(2)} 87.96`} transform="rotate(-90 18 18)"
          className="transition-[stroke-dasharray] duration-[700ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        />
        <g stroke="#fff" strokeWidth="1.6">
          <path d="M32.5 18h-4.7" />
          <path d="M18 32.5v-4.7" />
          <path d="M3.5 18h4.7" />
        </g>
      </svg>
      <span className="absolute grid place-items-center">{children}</span>
    </span>
  );
}

/**
 * How far through the programme they are — one control, not two.
 *
 * The share of Working Desk steps this account has completed, from its desk_progress — the same
 * counts as the Dashboard, My Submissions and Reports (lib/desk-record). Not labelled as certificate
 * progress: what the certificate requires of the desk is not decided here. Click it for the
 * milestone track and what is left to go. Below `lg`, only the gauge.
 */
function ProgramProgress() {
  const { desk, progress, state } = useDeskRecord();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useDismiss(ref, open, useCallback(() => setOpen(false), []));

  if (!desk || state !== "ready") return null;
  const c = recordCounts(desk, progress);
  const acts = c.steps;
  const done = c.stepsDone;
  const pct = acts ? Math.round((done / acts) * 100) : 0;
  // The next quarter mark still ahead, and how many steps reach it.
  const next = [25, 50, 75, 100].find((q) => q > pct);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`GRC 101 ${pct}% done, ${done} of ${acts} steps done. Show progress details`}
        className={`stage-press focus-ring flex h-11 items-center gap-2.5 rounded-full border px-1 lg:h-12 lg:pl-1 lg:pr-3 ${
          open
            ? "border-[#d2ccff] bg-white"
            : "border-[var(--frame-hair)] bg-white hover:border-[#d2ccff]"
        }`}
      >
        <Gauge pct={pct} size={34} stroke={3.2}>
          <CertIcon size={14} className="text-[#5b4fe9]" />
        </Gauge>
        <span className="hidden flex-col gap-1 whitespace-nowrap text-left lg:flex">
          <span className="text-[13.5px] leading-none text-[#4b4c63]">
            <b className="mr-0.5 font-mono text-[16px] font-semibold tracking-[-0.01em] text-[#191a2c]">{pct}%</b> of GRC 101
          </span>
          <span className="text-[12.5px] leading-none text-[#6b6c85]">
            <b className="font-mono font-semibold tabular-nums text-[#4b4c63]">{done}</b> of {acts} steps done
          </span>
        </span>
        <Icon name="chevronDown" size={14} className={`hidden text-[#6b6c85] transition-transform duration-200 lg:block ${open ? "rotate-180" : ""}`} />
      </button>

      <DropdownPanel open={open} className="fixed inset-x-3 top-[68px] p-4 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2.5 sm:w-[330px]">
        <div className="flex items-center gap-3.5">
          <Gauge pct={pct} size={72} stroke={3}>
            <span className="whitespace-nowrap text-[19px] font-semibold tracking-[-0.02em] text-[#191a2c]">
              {pct}<small className="text-[11px] font-medium text-[#6b6c85]">%</small>
            </span>
          </Gauge>
          <span>
            <b className="block text-[15px] font-semibold text-[#191a2c]">GRC 101 progress</b>
            <small className="mt-0.5 block text-[12.5px] text-[#6b6c85]">Steps completed on the Working Desk</small>
          </span>
        </div>

        <div className="mx-1 mb-1 mt-[18px]" aria-label="Milestones">
          <div className="relative h-1.5 rounded-full bg-[#e5e1ff]">
            <i className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#8b7cf8] to-[#5b4fe9]" style={{ width: `${pct}%` }} />
            {[25, 50, 75].map((q) => (
              <span
                key={q}
                className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                  pct >= q ? "border-white bg-[#5b4fe9] shadow-[0_0_0_1.5px_#5b4fe9]" : "border-[#d2ccff] bg-white"
                }`}
                style={{ left: `${q}%` }}
              />
            ))}
            <span
              className={`absolute left-full top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 ${
                pct >= 100 ? "border-white bg-[#5b4fe9] text-white" : "border-[#d2ccff] bg-white text-[#5b4fe9]"
              }`}
            >
              <CertIcon size={10} />
            </span>
          </div>
          <div className="relative mt-2.5 h-3.5 text-[11px] text-[#6b6c85]">
            <span className="absolute left-0">0</span>
            <span className="absolute left-1/4 -translate-x-1/2">25%</span>
            <span className="absolute left-1/2 -translate-x-1/2">50%</span>
            <span className="absolute left-3/4 -translate-x-1/2">75%</span>
            <span className="absolute right-0">100%</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#f3f3f9] px-3 py-2.5">
            <small className="block text-[11.5px] text-[#6b6c85]">Steps done</small>
            <b className="my-[3px] block text-[20px] font-semibold tracking-[-0.02em] tabular-nums text-[#191a2c]">{done}</b>
            <span className="whitespace-nowrap text-[11.5px] text-[#6b6c85]">of {acts}</span>
          </div>
          <div className="rounded-xl bg-[#f3f3f9] px-3 py-2.5">
            <small className="block text-[11.5px] text-[#6b6c85]">Left to go</small>
            <b className="my-[3px] block text-[20px] font-semibold tracking-[-0.02em] tabular-nums text-[#191a2c]">{acts - done}</b>
            <span className="whitespace-nowrap text-[11.5px] text-[#6b6c85]">
              {next ? `${next}% at step ${Math.ceil((acts * next) / 100)}` : "All steps done"}
            </span>
          </div>
        </div>

      </DropdownPanel>
    </div>
  );
}

/**
 * What the bar is for on every page but the Dashboard and the desk (which already show it): one click back to the
 * step the learner is on. Same plan and same next step as the Dashboard (lib/desk-plan). Under 900px there is no
 * room for it beside the bell and the account.
 */
function Resume() {
  const { user } = useAuth();
  const { desk, progress, start, state } = useDeskRecord();
  if (!desk || state !== "ready" || !user?.startDate) return null;
  const next = nextStep(desk, progress, planOf(desk, progress, start, ALL_WEEKS_OPEN || user.role === "admin"));
  if (!next) return null;
  return (
    <Link href={next.href} title="Go to your next step" data-bar-next className="stage-press focus-ring hidden min-w-0 shrink-[4] items-center gap-3 rounded-lg border border-[var(--frame-hair)] bg-white py-1 pl-3.5 pr-1.5 no-underline hover:border-[#d2ccff] min-[900px]:flex xl:min-w-[235px]">
      <span className="min-w-0 leading-tight">
        <span className="flex items-baseline gap-1.5 text-[12px] text-[var(--frame-muted)] lg:text-[13px]">Next<span className="font-mono font-medium text-indigo-700">{next.task.id}</span><span className="truncate">step {next.n} of {next.task.steps}</span></span>
        <span className="block truncate text-[13px] font-medium text-[var(--frame-ink)] lg:max-w-[340px] lg:text-[15px] xl:max-w-[460px]">{next.task.title}</span>
      </span>
      <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[var(--accent)] text-white lg:h-9 lg:w-9"><Icon name="chevronRight" size={18} strokeWidth={2.2} /></span>
    </Link>
  );
}

function DashTopBar({ openMobile }: { openMobile: () => void }) {
  const header = useRef<HTMLElement>(null);
  useHeaderHeight(header);
  const pathname = usePathname();
  const onDesk = pathname.startsWith("/app/desk");

  // One row that never changes shape: nothing in it expands, collapses or jumps. 64px, 72px on a desktop.
  return (
    <header ref={header} className="frame relative z-[35] h-16 shrink-0 lg:h-[72px] print:hidden">
      <div className="flex h-full items-center gap-1.5 px-2.5 max-sm:gap-1 max-sm:px-2 md:gap-3 md:px-4 md:pl-3">
        {/* Mobile: open the navigation drawer. */}
        <button onClick={openMobile} className={`${iconBtn} md:hidden`} aria-label="Open menu">
          <Icon name="menu" size={20} />
        </button>

        <Link href="/app" aria-label="GRC 101 Foundations, home" className="focus-ring hidden shrink-0 items-center gap-3 rounded-md pl-1 no-underline md:flex">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--stage)] text-white max-[1139px]:hidden lg:h-11 lg:w-11"><Icon name="shield" size={20} /></span>
          <span className="hidden leading-tight min-[1140px]:block">
            <b className="block text-[14px] font-semibold text-[var(--frame-ink)] lg:text-[17px]">GRC 101</b>
            <small className="block text-[12px] text-[var(--frame-muted)] lg:text-[14px]">Foundations</small>
          </span>
        </Link>

        {/* The mentee's two organisations, next to the programme they belong to. */}
        <OrgInfoButton tight={onDesk} />

        {/* The desk's dashboards (components/desk/dash-strip.tsx), behind a rule. Off the desk the slot is empty, and the
            rule goes with it: a hairline fencing off nothing. */}
        <span aria-hidden className="hidden h-7 w-px shrink-0 bg-[var(--frame-hair)] md:block [&:has(+div:empty)]:hidden" />
        <div id={TOPBAR_NAV_ID} className="flex min-w-0 flex-1 empty:hidden" />

        {!onDesk && pathname !== "/app" && <Resume />}

        <div className="min-w-2 flex-1 max-md:hidden [#app-topbar-nav:not(:empty)+&]:hidden" />

        <div className="flex shrink-0 items-center gap-1.5 max-sm:gap-0.5 md:gap-2">
          {/* On a phone the desk gives this room to the Dashboards button; its own week strip shows progress. */}
          <span className={onDesk ? "contents max-sm:hidden" : "contents"}><ProgramProgress /></span>
          <span className={onDesk ? "contents max-[379px]:hidden" : "contents"}><ThemeToggle className={iconBtn} /></span>
          <span data-tour="bell"><UpNext /></span>
          <span data-tour="account"><UserMenu /></span>
        </div>
      </div>
    </header>
  );
}


export function AppShell({ children }: { children: React.ReactNode }) {
  useDeskIdentity(); // the learner's names on every desk surface below (lib/desk/names.ts), set before any of it loads
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  // The mobile drawer is open on the page it was opened on: navigating closes it, with no effect to run.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const mobileOpen = openOn === pathname;
  const setMobileOpen = (open: boolean) => setOpenOn(open ? pathname : null);

  // The desk is a focus surface and wants the width: entering it folds the main menu to its icon
  // rail every time, and leaving it puts the menu back as it was. Opening the menu while on the desk
  // sticks until you leave. Desktop only in effect: on mobile the menu is a drawer anyway.
  const onDesk = pathname.startsWith("/app/desk");
  const beforeDesk = useRef<boolean | null>(null);
  useEffect(() => {
    if (onDesk && beforeDesk.current === null) {
      beforeDesk.current = collapsed;
      setCollapsed(true);
    } else if (!onDesk && beforeDesk.current !== null) {
      setCollapsed(beforeDesk.current);
      beforeDesk.current = null;
    }
    // Only crossing the desk boundary acts; toggling the menu by hand must not re-trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDesk]);

  // Close the mobile drawer on Escape.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className={`app-frame ${display.variable} h-screen flex overflow-hidden bg-[var(--frame)] lg:pr-[var(--ask-w,0px)] print:h-auto print:overflow-visible print:block print:bg-white`}>
      {/* Mobile drawer backdrop. */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[#1e1b4b]/35 md:hidden print:hidden"
          aria-hidden="true"
        />
      )}
      <DashSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 print:block">
        <DashTopBar openMobile={() => setMobileOpen(true)} />
        {/* The page is the sheet set into the frame: lighter than it, with one rounded corner where the two bars meet. */}
        <main className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden border-[var(--frame-hair)] bg-[var(--sheet)] max-md:border-t md:rounded-tl-xl md:border-l md:border-t print:h-auto print:overflow-visible print:border-0 print:bg-white">{children}</main>
      </div>
      {/* On the desk the corner belongs to its toolbar, so the button sits above it. */}
      <BadgeRevealWatcher />
      {/* One corner button: the AI mentor, with Report a problem inside it (owner, 27 Nov 2026). Open, it docks on the
          right and the page makes room (--ask-w above, and on the desk's step window). */}
      <StudyAssistant placement={pathname.startsWith("/app/desk") ? "bottom-[22px] right-5 max-lg:bottom-[84px] max-lg:right-4 max-sm:!bottom-[148px] max-sm:!right-2 max-sm:[&>button]:h-10 max-sm:[&>button]:px-1 max-sm:[&_[data-ask-label]]:sr-only" : "bottom-5 right-5"} />
      <div className="print:hidden"><WelcomeTour openNav={() => setMobileOpen(true)} /></div>
    </div>
  );
}
