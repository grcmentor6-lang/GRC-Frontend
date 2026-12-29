"use client";

import { BandFact, Block, Leaf, PageBand } from "@/components/app/page-band";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { CvSheet } from "@/components/cv/cv-sheet";
import { cvApi, type Cv } from "@/lib/cv";
import { useMethodBadges } from "@/components/badges/use-method-badges";

function ShareMenu({ cv }: { cv: Cv }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const publicUrl = `https://${cv.publicUrl}`;

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const shareLinkedIn = () => {
    window.open("https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(publicUrl), "_blank", "noopener,width=680,height=620");
    setOpen(false);
  };
  const emailEmployer = () => {
    const subject = encodeURIComponent(`${cv.profile.name} — GRC CV`);
    const body = encodeURIComponent(`${cv.profile.name} — GRC fieldwork (simulated engagements) on grcmentor.\n\nView the live CV: ${publicUrl}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    setOpen(false);
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(publicUrl); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const items: { id: string; icon: IconName; label: string; sub: string; onClick: () => void; accent?: boolean }[] = [
    { id: "li", icon: "linkedin", label: "Share to LinkedIn", sub: "Post to your profile feed", onClick: shareLinkedIn },
    { id: "mail", icon: "mail", label: "Email to an employer", sub: "Opens your mail client", onClick: emailEmployer },
    { id: "copy", icon: copied ? "check" : "link", label: copied ? "Link copied" : "Copy public link", sub: cv.publicUrl, onClick: copyLink, accent: copied },
  ];

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-indigo-600 text-white text-[12.5px] font-medium tracking-tight hover:bg-indigo-700 transition-colors shadow-[0_4px_14px_-4px_rgba(79,70,229,0.6)]">
        <Icon name="send" size={14} /> Share
        <Icon name="chevronDown" size={13} className={`-mr-1 opacity-80 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[286px] z-50 rounded-xl bg-white ring-1 ring-slate-200 shadow-[0_16px_48px_-16px_rgba(15,23,42,0.28)] p-1.5 origin-top-right">
          <div className="px-2.5 pt-2 pb-1.5"><div className="text-[13px] font-semibold text-slate-600">Share your CV</div></div>
          {items.map((it) => (
            <button key={it.id} onClick={it.onClick} className="w-full flex items-center gap-3 px-2.5 h-12 rounded-lg hover:bg-slate-50 transition-colors text-left">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center ring-1 ${it.accent ? "bg-emerald-50 text-emerald-600 ring-emerald-100" : "bg-slate-50 text-slate-500 ring-slate-200"}`}><Icon name={it.icon} size={15} strokeWidth={it.icon === "check" ? 3 : 1.8} /></span>
              <span className="min-w-0">
                <span className={`block text-[12.5px] font-medium tracking-tight ${it.accent ? "text-emerald-600" : "text-slate-800"}`}>{it.label}</span>
                <span className="block text-[11px] text-slate-400 tracking-tight truncate">{it.sub}</span>
              </span>
            </button>
          ))}
          <div className="my-1 h-px bg-slate-100" />
          <button onClick={() => { window.print(); setOpen(false); }} className="w-full flex items-center gap-3 px-2.5 h-12 rounded-lg hover:bg-slate-50 transition-colors text-left">
            <span className="w-8 h-8 rounded-lg flex items-center justify-center ring-1 bg-slate-50 text-slate-500 ring-slate-200"><Icon name="download" size={15} /></span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-medium tracking-tight text-slate-800">Download as PDF</span>
              <span className="block text-[11px] text-slate-400 tracking-tight">Print-ready document</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function CvPage() {
  const methodBadges = useMethodBadges();
  const [cv, setCv] = useState<Cv | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    cvApi.mine().then((c) => !cancelled && setCv(c)).catch(() => {}).finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="page-shell">
      <div className="cv-noprint mb-4">
        <PageBand
          title="My CV"
          facts={cv ? <>{cv.metrics.map((m) => <BandFact key={m.label} label={m.label} value={m.value} of={m.sub ? m.sub.replace(/^\/\s*/, "") : undefined} />)}</> : undefined}
          object={
            // The learner's own sheet, with their name on it, and a second sheet behind. Blank until the CV has loaded.
            <>
              <Block x={20} z={-20} w={290} h={8} d={110} tone="blank" />
              <Leaf x={96} z={-6} y={8} w={170} h={150} tone="blank" lean={-7} />
              <Leaf x={66} z={34} y={8} w={170} h={150} tone={cv ? "light" : "blank"} lean={-7} i={1}>
                <span className="flex h-full flex-col gap-[7px] p-3">
                  <span className="flex items-center gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-indigo-600 font-mono text-[11px] font-semibold text-white">{cv?.profile.initials ?? ""}</span>
                    <span className="truncate text-[12px] font-semibold">{cv?.profile.name ?? ""}</span>
                  </span>
                  {[88, 70, 94, 60, 82, 48].map((w) => <span key={w} className="h-[5px] rounded-sm bg-current opacity-20" style={{ width: `${w}%` }} />)}
                </span>
              </Leaf>
            </>
          }
        >
          <p>Auto-synced from your work on the Working Desk. Your email address is not on the CV.</p>
        </PageBand>
      </div>
      {cv && (
        <div className="cv-noprint mb-4 flex items-center justify-end gap-2">
          <button onClick={() => window.print()} className="focus-ring inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-800 hover:bg-slate-50 active:scale-[0.98]"><Icon name="download" size={14} /> Download</button>
          <ShareMenu cv={cv} />
        </div>
      )}

      {/* Waits for the badges too (null until progress and scores are read), so the sheet never says 0 earned first. */}
      {loading || (cv && !methodBadges) ? (
        <div aria-busy="true" role="status" aria-label="Loading your CV" className="overflow-hidden rounded-2xl border border-slate-200 bg-white motion-safe:animate-pulse">
          <Skeleton className="h-[190px] !rounded-none" />
          <div className="grid gap-4 p-8 md:p-10">{["w-1/3", "w-full", "w-11/12", "w-2/3", "w-1/4", "w-full", "w-5/6"].map((w, i) => <Skeleton key={i} className={`h-4 ${w}`} />)}</div>
        </div>
      ) : cv ? (
        <>
          <CvSheet cv={cv} methodBadges={methodBadges ?? undefined} />
        </>
      ) : (
        <div className="text-center text-[13px] text-slate-400 py-24">Couldn&apos;t load your CV. Please try again.</div>
      )}
    </div>
  );
}
