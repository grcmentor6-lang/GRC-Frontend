import { purposeForRef } from "@/lib/controls";

// The one readable control on the public pages: Annex A 5.9, as the Standards Library and the task that works it
// (T4.1, public/desk/sample.json) state it. The title is the published one and says so; the sentence under it is ours
// and says so (docs/FORM_LANGUAGE.md: a paraphrase is never set where a quotation sits). No clause text is held.
const REF = "Annex A 5.9";
const TITLE = "Inventory of information and other associated assets";
const ROWS: [string, string][] = [
  ["Worked in", "T4.1, week 4"],
  ["Task owner", "Cyber Risk Manager"],
  ["Steps", "11, six of them decisions"],
  ["Checked", "Automatically, when you submit"],
];

export function ControlCard({ className = "" }: { className?: string }) {
  return (
    <article aria-label={`${REF}: ${TITLE}`} className={`rounded-lg border border-[var(--stage-edge)] bg-[var(--stage-raise)] text-[var(--stage-text)] ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-[var(--stage-hair)] px-5 py-3">
        <span className="rounded-md border border-[var(--stage-edge)] bg-[var(--stage-well)] px-2 py-1 font-mono text-[13px] font-medium text-white">{REF}</span>
        <span className="font-mono text-[12px] text-[var(--stage-muted)]">ISO/IEC 27001:2022</span>
      </header>
      <div className="px-5 pb-5 pt-4">
        <p className="text-[12px] text-[var(--stage-muted)]">Control title, as published</p>
        <p className="mt-1 text-[19px] font-semibold leading-[1.3] text-white" style={{ textWrap: "balance" }}>{TITLE}</p>
        <p className="mt-4 border-t border-[var(--stage-hair)] pt-3 text-[12px] text-[var(--stage-muted)]">In plain terms, by grcmentor</p>
        <p className="mt-1 text-[14px] leading-[1.55] text-[var(--stage-dim)]">{purposeForRef(REF)}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 border-t border-[var(--stage-hair)] pt-4 text-[13px]">
          {ROWS.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[var(--stage-muted)]">{k}</dt>
              <dd className="m-0 font-mono text-[var(--stage-text)]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
