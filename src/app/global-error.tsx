"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import { isPlatformPath, savedTheme } from "@/lib/theme";

/** A page that failed to render. Next shows its own "This page couldn't load" without this file; this one says the
 *  same and also reports the error (lib/report-error.ts), which never reaches `window` once React has caught it.
 *  It replaces the root layout, so it carries its own html and body and no stylesheet. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => reportError(error, "render"), [error]);
  const button = { padding: "8px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" } as const;
  // This page replaces the root layout, so it reads the theme itself (app routes only, as everywhere).
  const platform = typeof window !== "undefined" && isPlatformPath(location.pathname);
  const dark = platform && savedTheme() === "dark";
  const [ground, ink, sub, edge, card, fill] = dark ? ["#0C1229", "#EAF0FF", "#B4C0E4", "#44528F", "#151E47", "#3C4A86"]
    : platform ? ["#F5F6FD", "#0B1130", "#44528F", "#CFD5EC", "#fff", "#0B1130"] : ["#FAFAF7", "#111827", "#4B5563", "#D1D5DB", "#fff", "#111827"];
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: ink, background: ground, colorScheme: dark ? "dark" : "light" }}>
        <title>This page could not load</title>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>This page could not load</h1>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: sub, margin: "8px 0 16px" }}>
              Your saved work is safe. Reload to try again, or go back to the page you came from.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => window.location.reload()} style={{ ...button, border: `1px solid ${fill}`, background: fill, color: "#fff" }}>Reload</button>
              <button type="button" onClick={() => window.history.back()} style={{ ...button, border: `1px solid ${edge}`, background: card, color: ink }}>Back</button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
