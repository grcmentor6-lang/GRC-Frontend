import { useMemo } from "react";
import QRCode from "qrcode";

import type { Certificate } from "@/lib/certificate";
import { CERT_DISCLAIMER } from "@/lib/legal";

const SERIF = "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif";
const MONO = "var(--font-plex-mono), ui-monospace, monospace";

/** Wax-style gold seal. */
function Seal() {
  return (
    <div className="relative flex flex-col items-center" style={{ width: 132 }}>
      <div className="absolute" style={{ top: 78, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 10 }}>
        <div style={{ width: 26, height: 64, transform: "rotate(-10deg)", background: "linear-gradient(180deg,#4f46e5,#312e81)", clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)" }} />
        <div style={{ width: 26, height: 64, transform: "rotate(10deg)", background: "linear-gradient(180deg,#4f46e5,#312e81)", clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)" }} />
      </div>
      <div className="relative" style={{ width: 118, height: 118, zIndex: 2 }}>
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, #F4D98B, #D4A93F 55%, #A9781F 100%)", boxShadow: "0 6px 18px -4px rgba(169,120,31,0.55), inset 0 1px 2px rgba(255,255,255,0.6)" }} />
        <div className="absolute rounded-full" style={{ inset: 7, border: "1.5px dashed rgba(255,255,255,0.6)" }} />
        <div className="absolute rounded-full flex flex-col items-center justify-center text-center" style={{ inset: 13, background: "radial-gradient(circle at 40% 30%, #fffdf7, #f6edd6)", boxShadow: "inset 0 1px 3px rgba(169,120,31,0.35)" }}>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 40, lineHeight: 1, color: "#7c5a16", marginTop: 2 }}>G</span>
          <span style={{ fontSize: 7.5, letterSpacing: "0.18em", color: "#9a7320", marginTop: 1, fontWeight: 600 }}>COMPLETED</span>
          <span style={{ fontSize: 7, letterSpacing: "0.12em", color: "#b08a3a", marginTop: 1 }}>EST. 2026</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Real, scannable QR of the public verification URL. Not decoration — a printed certificate is
 * the one place a reader has no link to click, so the code has to actually resolve.
 */
function VerifyQR({ url, size = 54 }: { url?: string | null; size?: number }) {
  const qr = useMemo(() => {
    if (!url) return null;
    try {
      return QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
    } catch {
      return null;
    }
  }, [url]);

  if (!qr) {
    return (
      <div style={{ width: size, height: size, border: "1px dashed rgba(49,46,129,0.3)", borderRadius: 4 }} />
    );
  }

  const n = qr.size;
  const rects: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.data[r * n + c]) rects.push(`M${c} ${r}h1v1h-1z`);
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label="Scan to verify this credential">
      <rect width={n} height={n} fill="#FCFBF6" />
      <path d={rects.join("")} fill="#1e1b3a" />
    </svg>
  );
}

export interface CertStat { value: string; label: string }

/**
 * The certificate document. Fixed 1000px design width — the caller scales it to fit.
 * `preview` watermarks the sheet when the credential has not yet been issued; a lapsed
 * credential watermarks itself from `cert.expired`.
 */
export function CertificateSheet({
  cert,
  stats,
  preview = false,
}: {
  cert: Pick<Certificate, "eyebrow" | "programTitle" | "blurb" | "recipient" | "standards" | "credentialId" | "verifyUrl" | "issueDate" | "mentor" | "issuer"> & Partial<Pick<Certificate, "expiryDate" | "expired">>;
  stats: CertStat[];
  preview?: boolean;
}) {
  const credentialId = cert.credentialId ?? "— none: not issued —";
  const verifyLabel = cert.verifyUrl?.replace(/^https?:\/\//, "") ?? "nothing to verify yet";
  return (
    // Not issued: the sheet is greyed out, so a progress record never passes for the credential in colour.
    <div id="cert-sheet" data-paper className="relative" style={{ width: 1000, background: "#FCFBF6", fontFamily: "var(--font-plex-sans), sans-serif", ...(preview ? { filter: "grayscale(1)", opacity: 0.6 } : {}) }}>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(1200px 500px at 50% -10%, rgba(79,70,229,0.05), transparent 60%), radial-gradient(800px 500px at 50% 120%, rgba(201,154,63,0.06), transparent 60%)" }} />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none" style={{ opacity: 0.035 }}>
        <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 460, color: "#312e81", lineHeight: 1 }}>G</span>
      </div>
      {(preview || cert.expired) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none" style={{ transform: "rotate(-24deg)" }}>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: preview ? 110 : 150, letterSpacing: "0.1em", color: preview ? "rgba(49,46,129,0.13)" : "rgba(190,18,60,0.08)" }}>{preview ? "NOT ISSUED" : "EXPIRED"}</span>
        </div>
      )}

      <div className="absolute" style={{ inset: 18, border: "2px solid #312e81" }} />
      <div className="absolute" style={{ inset: 25, border: "1px solid #C99A3F" }} />
      {([["top", "left"], ["top", "right"], ["bottom", "left"], ["bottom", "right"]] as const).map(([v, hh], i) => (
        <div key={i} className="absolute" style={{ [v]: 18, [hh]: 18, width: 14, height: 14, transform: `translate(${hh === "left" ? "-50%" : "50%"},${v === "top" ? "-50%" : "50%"}) rotate(45deg)`, background: "linear-gradient(135deg,#E8C77A,#B8860B)" } as React.CSSProperties} />
      ))}

      <div className="relative flex flex-col items-center text-center" style={{ padding: "58px 76px 46px" }}>
        <div className="flex items-center gap-2.5" style={{ marginBottom: 6 }}>
          <span className="inline-flex items-center justify-center" style={{ width: 26, height: 26, borderRadius: 7, background: "linear-gradient(135deg,#4f46e5,#7c3aed)", color: "#fff", fontFamily: MONO, fontWeight: 600, fontSize: 13 }}>G</span>
          <span style={{ fontSize: 11, letterSpacing: "0.34em", textTransform: "uppercase", color: "#6b6680", fontWeight: 600 }}>grcmentor</span>
        </div>
        <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 40, lineHeight: 1.05, color: "#1e1b3a", letterSpacing: "0.01em" }}>Certificate of Completion</div>
        <div className="flex items-center justify-center gap-3" style={{ marginTop: 12, marginBottom: 18 }}>
          <span style={{ height: 1, width: 56, background: "linear-gradient(90deg,transparent,#C99A3F)" }} />
          <span style={{ fontSize: 10.5, letterSpacing: "0.26em", textTransform: "uppercase", color: "#9a7320", fontWeight: 600 }}>{cert.eyebrow}</span>
          <span style={{ height: 1, width: 56, background: "linear-gradient(90deg,#C99A3F,transparent)" }} />
        </div>

        <div style={{ fontSize: 12.5, letterSpacing: "0.06em", color: "#6b6680" }}>{preview ? "Progress record, not a certificate, for" : "This is to certify that"}</div>
        <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 58, lineHeight: 1.1, color: "#312e81", margin: "6px 0 4px" }}>{cert.recipient}</div>
        <div style={{ width: 280, height: 1, background: "linear-gradient(90deg,transparent,#C99A3F,transparent)", marginBottom: 16 }} />

        {/* A preview certifies nothing: it says what is in progress, not what was done. */}
        <p style={{ maxWidth: 640, fontSize: 14, lineHeight: 1.7, color: "#3a3647" }}>
          {preview ? (
            <>is working towards the <span style={{ fontWeight: 600, color: "#1e1b3a" }}>{cert.programTitle}</span>. Not issued: the figures below are progress so far, not an award.</>
          ) : (
            <>has successfully completed the <span style={{ fontWeight: 600, color: "#1e1b3a" }}>{cert.programTitle}</span>, {cert.blurb}</>
          )}
        </p>

        {/* The sheet is a fixed-width document, so a fifth stat tightens the gutter rather than
            wrapping the row. */}
        <div className="flex items-stretch justify-center" style={{ gap: 0, marginTop: 22 }}>
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="flex flex-col items-center"
              style={{ padding: stats.length > 4 ? "0 15px" : "0 22px", borderLeft: i ? "1px solid rgba(49,46,129,0.14)" : "none" }}
            >
              <span style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 28, color: "#4f46e5", lineHeight: 1 }}>{s.value}</span>
              <span style={{ fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "#6b6680", marginTop: 5 }}>{s.label}</span>
            </div>
          ))}
        </div>

        {cert.standards.length > 0 && (
          <div className="flex items-center justify-center flex-wrap" style={{ gap: 7, marginTop: 22 }}>
            {cert.standards.map((s) => (
              <span key={s} style={{ fontSize: 10, letterSpacing: "0.02em", color: "#4a4660", border: "1px solid rgba(201,154,63,0.5)", background: "rgba(201,154,63,0.07)", borderRadius: 999, padding: "3px 10px", fontWeight: 500 }}>{s}</span>
            ))}
          </div>
        )}

        <div className="w-full flex items-end justify-between" style={{ marginTop: 34 }}>
          <div className="flex flex-col items-center" style={{ width: 210 }}>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 24, color: "#312e81", lineHeight: 1 }}>{cert.mentor.name}</span>
            <span style={{ height: 1, width: "100%", background: "#312e81", opacity: 0.35, margin: "8px 0 6px" }} />
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "#1e1b3a", letterSpacing: "0.04em" }}>{cert.mentor.name}</span>
            <span style={{ fontSize: 9, color: "#6b6680", marginTop: 1 }}>{cert.mentor.title}</span>
          </div>

          <div className="flex flex-col items-center" style={{ marginBottom: 2 }}>
            {preview ? <div style={{ width: 118, height: 118, borderRadius: "50%", border: "1.5px dashed rgba(49,46,129,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, letterSpacing: "0.14em", color: "#6b6680", fontWeight: 600 }}>NOT ISSUED</div> : <Seal />}
            <div className="flex items-center gap-2.5" style={{ marginTop: 16 }}>
              <VerifyQR url={cert.verifyUrl} size={54} />
              <div className="text-left">
                <div style={{ fontSize: 8.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9a7320", fontWeight: 600 }}>Credential ID</div>
                <div style={{ fontFamily: MONO, fontSize: 10, color: "#3a3647", marginTop: 1 }}>{credentialId}</div>
                <div style={{ fontFamily: MONO, fontSize: 8.5, color: "#6b6680", marginTop: 2 }}>{verifyLabel}</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center" style={{ width: 210 }}>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 24, color: "#312e81", lineHeight: 1 }}>{cert.issuer.name}</span>
            <span style={{ height: 1, width: "100%", background: "#312e81", opacity: 0.35, margin: "8px 0 6px" }} />
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "#1e1b3a", letterSpacing: "0.04em" }}>{cert.issuer.name}</span>
            <span style={{ fontSize: 9, color: "#6b6680", marginTop: 1 }}>{cert.issuer.title}</span>
          </div>
        </div>

        <div style={{ fontSize: 9.5, letterSpacing: "0.14em", textTransform: "uppercase", color: cert.expired ? "#be123c" : "#9a7320", marginTop: 22 }}>
          {cert.issueDate ? `Issued ${cert.issueDate}` : "Not issued"}
          {cert.expiryDate ? ` · ${cert.expired ? "Expired" : "Valid until"} ${cert.expiryDate}` : ""}
        </div>
        {/* What the credential is not, on the document itself: a reader of a printed copy has no Terms to click. */}
        <p style={{ maxWidth: 700, fontSize: 9.5, lineHeight: 1.5, color: "#6b6680", marginTop: 10 }}>{CERT_DISCLAIMER}</p>
      </div>
    </div>
  );
}

export { Seal, VerifyQR };
