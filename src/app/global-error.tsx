"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/** A page that failed to render. Next shows its own "This page couldn't load" without this file; this one says the
 *  same and also reports the error (lib/report-error.ts), which never reaches `window` once React has caught it.
 *  It replaces the root layout, so it carries its own html and body and no stylesheet. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => reportError(error, "render"), [error]);
  const button = { padding: "8px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" } as const;
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: "#111827", background: "#FAFAF7" }}>
        <title>This page could not load</title>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>This page could not load</h1>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: "#4B5563", margin: "8px 0 16px" }}>
              Your saved work is safe. Reload to try again, or go back to the page you came from.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => window.location.reload()} style={{ ...button, border: "1px solid #111827", background: "#111827", color: "#fff" }}>Reload</button>
              <button type="button" onClick={() => window.history.back()} style={{ ...button, border: "1px solid #D1D5DB", background: "#fff", color: "#111827" }}>Back</button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
