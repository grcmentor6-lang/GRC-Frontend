import { Archivo } from "next/font/google";

// The display face: Archivo with its width axis, set a little wide, for headings only (docs/site-redesign/PLAN.md).
// Loaded here and put on a root (landing page, auth layout, app shell), so the body font in app/layout.tsx is untouched.
export const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
