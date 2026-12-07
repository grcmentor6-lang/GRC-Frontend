import Link from "next/link";
import { Logo } from "@/components/ui/primitives";

export const metadata = { title: "Page not found | grcmentor" };

/** Any address that matches no page. Same ground and wordmark as the public site, one way out. */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#FAFAF7] grid place-items-center px-6">
      <div className="max-w-md">
        <Logo large />
        <p className="mt-8 font-mono text-[12px] text-slate-500">404</p>
        <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-slate-900 leading-[1.15]">This page does not exist</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          The address may be mistyped, or the page may have moved. Your account and your work are not affected.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="focus-ring inline-flex h-10 items-center rounded-xl bg-indigo-600 px-4 text-[14px] font-semibold text-white no-underline hover:bg-indigo-700">
            Go to the home page
          </Link>
          <Link href="/app" className="focus-ring inline-flex h-10 items-center rounded-xl bg-white px-4 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200 no-underline hover:bg-slate-50">
            Open my dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
