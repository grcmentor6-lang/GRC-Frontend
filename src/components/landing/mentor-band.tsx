import { Icon } from "@/components/ui/icon";

// The three calls with a human mentor (owner, 9 Dec 2026), as their own band: the one place a person is part of
// GRC 101. They are for doubts; nothing here may say the mentor grades or reviews work (lib/no-mentor-review.test.ts).
const MENTOR_SESSIONS: [string, string, string][] = [
  ["Week 4", "Your first month", "Bring what did not click in the early tasks and get it explained by someone who does this work."],
  ["Week 8", "The hard calls", "Talk through the decisions you found difficult and how a practitioner would reason about them."],
  ["Week 12", "The finish", "Questions on your whole engagement, and where to take it next in your career."],
];

export function MentorBand({ className = "bg-[#f3f4fb] pb-20" }: { className?: string }) {
  return (
    <section id="mentor" className={`scroll-mt-20 ${className}`}>
      <div className="max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-14 items-center rounded-3xl bg-white ring-1 ring-slate-200/70 shadow-card px-7 py-10 md:px-12 md:py-12">
          <div>
            <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-emerald-50 ring-1 ring-emerald-200 text-[12px] font-semibold tracking-tight text-emerald-700">
              <Icon name="chat" size={13} /> Included in GRC 101
            </div>
            <h2 className="font-display mt-4 text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1] text-slate-900" style={{ textWrap: "balance" }}>
              Three one-to-one sessions with a <span className="text-emerald-600">human mentor</span>
            </h2>
            <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed tracking-tight text-slate-500" style={{ textWrap: "pretty" }}>
              The work is checked automatically, but you are not left alone with it. Every four weeks you sit down with a GRC mentor, face to face on a call, to clear your doubts and deepen your understanding.
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-3 max-w-md">
              {[["3", "sessions"], ["30", "minutes each"], ["1:1", "on Microsoft Teams"]].map(([big, small]) => (
                <div key={small} className="rounded-xl bg-slate-50 ring-1 ring-slate-200/70 px-3 py-3">
                  <dt className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 tabular-nums leading-none">{big}</dt>
                  <dd className="mt-1.5 text-[11.5px] text-slate-500 tracking-tight leading-snug">{small}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[12.5px] text-slate-500 tracking-tight">You pick a time that suits you. The invitation and the Teams link arrive by email.</p>
          </div>
          <ol className="relative space-y-3">
            {MENTOR_SESSIONS.map(([week, title, body], i) => (
              <li key={week} className="flex gap-4 rounded-2xl bg-slate-50/70 ring-1 ring-slate-200/70 p-4 md:p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white text-[15px] font-semibold tabular-nums">{i + 1}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h3 className="text-[15.5px] font-semibold tracking-tight text-slate-900">{title}</h3>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-700">After {week}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
