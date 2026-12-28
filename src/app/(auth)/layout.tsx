import { AuthProvider } from "@/components/auth/auth-provider";
import { Ground } from "@/components/landing/ground";
import Link from "next/link";
import { Logo } from "@/components/ui/primitives";
import { LEGAL_LINKS } from "@/lib/legal";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Ground>
      <main className="flex flex-col items-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-[460px]">
          <div className="flex justify-center mb-8">
            <Logo large />
          </div>
          {children}
          <nav aria-label="Legal" className="mt-6 flex justify-center flex-wrap gap-x-4 gap-y-1 text-[14px] text-slate-500">
            {LEGAL_LINKS.map(([l, h]) => (
              <Link key={h} href={h} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">{l}</Link>
            ))}
          </nav>
        </div>
      </main>
      </Ground>
    </AuthProvider>
  );
}
