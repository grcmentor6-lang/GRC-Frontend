import Link from "next/link";
import { Ground } from "@/components/landing/ground";
import { Logo } from "@/components/ui/primitives";

export const metadata = { title: "Page not found | grcmentor" };

/** Any address that matches no page. Same ground and wordmark as the public site, one way out. */
export default function NotFound() {
  return (
    <Ground className="grid place-items-center">
    <main className="px-6 py-16">
      <div className="max-w-md">
        <Logo large />
        <p className="mt-8 font-mono text-[14px] text-slate-500">404</p>
        <h1 className="mt-1 font-semibold text-slate-900 !text-[44px]">This page does not exist</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          The address may be mistyped, or the page may have moved. Your account and your work are not affected.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="focus-ring inline-flex h-12 items-center rounded-xl bg-indigo-600 px-5 text-[14px] font-semibold text-white no-underline hover:bg-indigo-700">
            Go to the home page
          </Link>
          <Link href="/app" className="focus-ring inline-flex h-12 items-center rounded-[14px] bg-white px-5 text-[16px] font-semibold text-slate-700 ring-1 ring-slate-200 no-underline hover:bg-slate-50">
            Open my dashboard
          </Link>
        </div>
      </div>
    </main>
    </Ground>
  );
}
