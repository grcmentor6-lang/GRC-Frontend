"use client";

// Counts a visit to a public page on our own API (backend api/visits.py): the page's name and nothing else. No cookie, no
// browser storage and no outside service, so the cookie notice stays a notice. One count per page per page load.
// The first count of a load also carries where the visitor came from, as one word (lib/visit-source.ts).
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { visitSource } from "@/lib/visit-source";

const PAGES: Record<string, string> = { "/": "landing", "/tracks/grc-101": "track", "/universities": "universities", "/waitlist": "waitlist", "/signup": "signup", "/checkout": "checkout" };
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:8000";
const sent = new Set<string>();

export function VisitCount() {
  const page = PAGES[usePathname() ?? ""];
  useEffect(() => {
    if (!page || sent.has(page)) return;
    const source = sent.size === 0 ? visitSource(document.referrer, window.location.search, window.location.hostname) : undefined;
    sent.add(page);
    // A count that fails is a count lost, never the visitor's problem.
    fetch(`${API}/visit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page, source }), keepalive: true }).catch(() => {});
  }, [page]);
  return null;
}
