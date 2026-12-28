import { AuthProvider } from "@/components/auth/auth-provider";
import Link from "next/link";
import { Logo } from "@/components/ui/primitives";
import { LEGAL_LINKS } from "@/lib/legal";
import { display } from "@/components/landing/display-font";
import { HeroCard, HeroField } from "@/components/landing/hero-card";
import css from "@/components/landing/landing.module.css";

// The account pages (sign in, sign up, checkout, …): the form on the light sheet, and beside it on a desktop the
// landing hero's own stage, one readable control in front of the field of control cards (docs/site-redesign/PLAN.md).
// The panel is a picture: it is aria-hidden as a whole and hidden under 1024px, where the form has the screen.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <main className={`${display.variable} grid min-h-screen bg-[var(--sheet)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]`}>
        <div className="site-zoom flex flex-col items-center px-6 py-12 lg:justify-center">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 flex justify-center">
              <Logo />
            </div>
            {children}
            <nav aria-label="Legal" className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
              {LEGAL_LINKS.map(([l, h]) => (
                <Link key={h} href={h} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">{l}</Link>
              ))}
            </nav>
          </div>
        </div>
        <aside aria-hidden className={`${css.root} ${css.hero} relative hidden items-center justify-center overflow-clip px-14 lg:flex`}>
          <HeroField />
          <div className="relative w-full max-w-[470px]"><HeroCard /></div>
        </aside>
      </main>
    </AuthProvider>
  );
}
