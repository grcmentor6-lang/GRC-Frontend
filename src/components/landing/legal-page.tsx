import Link from "next/link";
import { Nav, SiteFooter } from "@/components/landing/chrome";
import s from "@/components/landing/site.module.css";
import { LAST_UPDATED, LEGAL_LINKS, TBC } from "@/lib/legal";

// One shell for /privacy, /terms, /cookies and /refunds: the landing chrome, a narrow reading column,
// and a contents list built from the sections each page passes in.

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export function LegalPage({ path, title, intro, sections }: { path: string; title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <Nav />
      <main className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-10 md:pt-14 pb-16 md:grid md:grid-cols-[230px_minmax(0,1fr)] md:gap-12">
        <aside className="hidden md:block">
          <nav aria-label="Legal pages" className="sticky top-28 space-y-6">
            <ul className="space-y-1">
              {LEGAL_LINKS.map(([l, h]) => (
                <li key={h}>
                  <Link
                    href={h}
                    aria-current={h === path ? "page" : undefined}
                    className={`focus-ring block rounded-xl px-3 py-1.5 text-[15.5px] tracking-tight no-underline ${h === path ? "bg-indigo-100 font-semibold text-slate-900" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    {l === "Privacy" ? "Privacy Policy" : l === "Terms" ? "Terms of Service" : l === "Cookies" ? "Cookie Policy" : "Refund policy"}
                  </Link>
                </li>
              ))}
            </ul>
            <div>
              <div className="px-3 text-[15px] font-semibold text-slate-900">On this page</div>
              <ol className="mt-2 space-y-1">
                {sections.map((x, i) => (
                  <li key={x.id}>
                    <a href={`#${x.id}`} className="focus-ring block rounded-md px-3 py-1 text-[14.5px] leading-snug text-slate-500 no-underline hover:text-slate-900">
                      {i + 1}. {x.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        </aside>

        <article className="min-w-0 max-w-[720px]">
          <header className="border-b border-slate-200 pb-6">
            <h1 className={s.h2}>{title}</h1>
            <p className="mt-2 text-[15px] text-slate-500">Last updated {LAST_UPDATED}</p>
            <div className="mt-4 text-[17px] leading-relaxed text-slate-600 tracking-tight">{intro}</div>
          </header>
          {/* Phones: the other legal pages as a row of chips, since the side rail is hidden. */}
          <nav aria-label="Legal pages" className="md:hidden mt-4 flex flex-wrap gap-2">
            {LEGAL_LINKS.filter(([, h]) => h !== path).map(([l, h]) => (
              <Link key={h} href={h} className="focus-ring inline-flex h-8 items-center rounded-full bg-white px-3 text-[13px] font-medium text-slate-700 ring-1 ring-slate-200 no-underline">
                {l}
              </Link>
            ))}
          </nav>
          <div>
            {sections.map((x, i) => (
              <section key={x.id} id={x.id} className="scroll-mt-28 pt-8">
                <h2 className="font-display text-[24px] font-semibold text-slate-900">
                  <span className="mr-2.5 text-[#A79BFF]">{i + 1}</span>
                  {x.title}
                </h2>
                <div className="mt-3 space-y-3 text-[17px] leading-[1.7] text-slate-700 [&_a]:text-[#C9C1FF] [&_a]:underline [&_a]:underline-offset-2 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-slate-900 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                  {x.body}
                </div>
              </section>
            ))}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}

/** A value from lib/legal.ts: shown as is, or highlighted when it is still the placeholder. */
export function Fill({ v }: { v: string | null }) {
  return v ? <>{v}</> : <mark className="rounded-sm bg-amber-100 px-1 text-amber-900">{TBC}</mark>;
}

/** A small table. On a phone each row stacks into a block (first cell as its heading), so nothing scrolls sideways. */
export function LegalTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="rounded-2xl ring-1 ring-slate-200 bg-white overflow-hidden">
      <table className="w-full border-collapse text-left text-[15.5px] leading-snug">
        <thead className="max-sm:hidden">
          <tr className="bg-slate-50 text-[15px] text-slate-500">
            {head.map((h) => (
              <th key={h} className="px-3.5 py-2.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={`align-top max-sm:block max-sm:px-3.5 max-sm:py-3 ${i ? "border-t border-slate-100" : ""}`}>
              {r.map((c, j) => (
                <td key={j} className={`px-3.5 py-2.5 max-sm:block max-sm:p-0 ${j === 0 ? "font-medium text-slate-900" : "text-slate-600 max-sm:mt-1"}`}>
                  {/* Phones lose the header row, so each later cell carries its column name. */}
                  {j > 1 && <span className="sm:hidden font-semibold text-slate-500">{head[j]}: </span>}
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
