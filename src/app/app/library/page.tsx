"use client";

import Link from "next/link";
import { BandFact, Block, PageBand } from "@/components/app/page-band";
import { LibraryProvenance } from "@/components/app/library";
import { LIBRARY, entriesOf, partsOf } from "@/lib/library";
import { STANDARD_BY_ID } from "@/lib/standards";
import { isFocus } from "@/lib/focus";
import { LATER_BOX, LATER_INK, LaterTag } from "@/components/app/later";

/** Every standard GRC 101 is graded against. Tasks link into it; this is the way in without one. */
export default function LibraryPage() {
  // The focus standards first; the rest greyed, still openable.
  const list = [...LIBRARY].sort((a, b) => +isFocus(b.id) - +isFocus(a.id));
  const count = (id: string) => entriesOf(LIBRARY.find((x) => x.id === id)!).length;
  const total = LIBRARY.reduce((n, x) => n + entriesOf(x).length, 0);
  const most = Math.max(...LIBRARY.map((x) => entriesOf(x).length));
  return (
    <div className="page-shell space-y-4">
      <PageBand
        title="Standards library"
        facts={<>
          <BandFact label="standards" value={LIBRARY.length} />
          <BandFact label="clauses and controls" value={total} />
          <BandFact label="in ISO/IEC 27001" value={count("iso27001")} />
        </>}
        object={
          // One rack per standard, as tall as it has items; the ones GRC 101 works on are lit.
          <>{list.map((x, i) => (
            <Block key={x.id} x={i * 58} w={44} d={70} h={Math.round(40 + (entriesOf(x).length / most) * 120)} tone={isFocus(x.id) ? "steel" : "blank"} i={i}>
              <span className="block pt-2 text-center font-mono text-[11px] font-semibold text-white/90">{entriesOf(x).length}</span>
            </Block>
          ))}</>
        }
      >
        <p>
          Every clause and control of five standards, as a graphic you can present or share, and in plain
          terms. GRC 101 works on ISO/IEC 27001. The greyed standards are here to read.
        </p>
      </PageBand>
      <LibraryProvenance />
      <ul className="m-0 list-none divide-y divide-slate-200 border-y border-slate-200 p-0">
        {list.map((x) => {
          const meta = STANDARD_BY_ID[x.id];
          const later = !isFocus(x.id);
          return (
            <li key={x.id}>
              <Link href={`/app/library/${x.id}`} className={`row-link focus-ring grid grid-cols-[minmax(0,1fr)] items-baseline gap-x-6 gap-y-1 px-3 py-4 sm:grid-cols-[220px_minmax(0,1fr)_auto] ${later ? `${LATER_BOX} ${LATER_INK}` : ""}`}>
                <span className="min-w-0">
                  <span className="block text-[16px] font-semibold tracking-tight text-slate-900">{meta?.code}</span>
                  <span className="block text-[13px] text-slate-600">{meta?.fullName}</span>
                  {later && <LaterTag className="mt-1.5" />}
                </span>
                <span className="min-w-0 text-[14px] leading-relaxed text-slate-600" style={{ textWrap: "pretty" }}>
                  {meta?.description}
                  <span className="mt-1 block font-mono text-[12px] text-slate-500">{partsOf(x).join(", ")}</span>
                </span>
                <span className="font-mono text-[13px] tabular-nums text-slate-700">{entriesOf(x).length} items</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
