import { AuthProvider } from "@/components/auth/auth-provider";
import Link from "next/link";
import { Logo } from "@/components/ui/primitives";
import { LEGAL_LINKS } from "@/lib/legal";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <main className="min-h-screen bg-[#FAFAF7] flex flex-col items-center px-6 py-12">
        <div className="w-full max-w-[420px]">
          <div className="flex justify-center mb-8">
            <Logo />
          </div>
          {children}
          <nav aria-label="Legal" className="mt-6 flex justify-center flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-500">
            {LEGAL_LINKS.map(([l, h]) => (
              <Link key={h} href={h} className="focus-ring rounded-md px-1 py-0.5 no-underline hover:text-slate-700">{l}</Link>
            ))}
          </nav>
        </div>
      </main>
    </AuthProvider>
  );
}
