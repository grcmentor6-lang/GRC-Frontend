/** Where a visitor came from, as one word from a fixed list (owner, 16 Dec 2026). Only this word is sent with the
 *  visit count: never the referring address itself. A link's utm_source wins, because a link we post says so. */
export const SOURCES = ["google", "bing", "duckduckgo", "linkedin", "facebook", "instagram", "x", "youtube", "reddit",
  "whatsapp", "chatgpt", "email", "other", "direct"] as const;
export type VisitSource = (typeof SOURCES)[number];

const HOSTS: [RegExp, VisitSource][] = [
  [/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"], [/(^|\.)(facebook\.com|fb\.com)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(^|\.)(chatgpt\.com|openai\.com)$/, "chatgpt"],
  [/(^|\.)(mail\.google\.com|outlook\.(live|office)\.com|mail\.yahoo\.com)$/, "email"],
];

export function visitSource(referrer: string, search: string, ownHost: string): VisitSource {
  const utm = new URLSearchParams(search).get("utm_source")?.trim().toLowerCase();
  if (utm) return (SOURCES as readonly string[]).includes(utm) ? (utm as VisitSource) : "other";
  let host = "";
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return "direct"; }
  const bare = (h: string) => h.replace(/^www\./, "");
  if (!host || bare(host) === bare(ownHost.toLowerCase())) return "direct";
  // email before google, so mail.google.com is not counted as a search
  const email = HOSTS.find(([re, s]) => s === "email" && re.test(host));
  if (email) return "email";
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? "other";
}
