import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { display } from "@/components/landing/display-font";
import { CookieNotice } from "@/components/legal/cookie-notice";
import { VisitCount } from "@/components/visit-count";
import { ThemeSync } from "@/components/app/theme";
import { THEME_SCRIPT } from "@/lib/theme";
import { IS_PRODUCTION } from "@/lib/flags";
import { SITE_URL } from "@/lib/legal";

// IBM Plex (2026-10-09): Sans for reading, Mono for every code, tag, label and figure — the
// register look of the key-results strip, carried across the app. Plex was drawn for enterprise
// and regulated work and stays legible for readers whose first language is not English.
const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Display serif for the verifiable certificate.
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  // Where the link-preview image (opengraph-image.png beside this file) is addressed from. Set for production only:
  // on Vercel, Next works out the testing site's own address.
  metadataBase: IS_PRODUCTION ? new URL(SITE_URL) : undefined,
  title: "grcmentor — Become a job-ready GRC professional",
  description:
    "Hands-on governance, risk and compliance experience. Work 25 tasks over 12 weeks for two simulated client organisations, against ISO 27001, SOC 2, GDPR and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} ${cormorant.variable} ${display.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* Dark theme before the first paint, on /app only (lib/theme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
        <ThemeSync />
        <CookieNotice />
        <VisitCount />
      </body>
    </html>
  );
}
