import type { MetadataRoute } from "next";
import { WAITLIST_MODE } from "@/lib/flags";
import { LEGAL_LINKS, SITE_URL } from "@/lib/legal";

/** The public pages. In waitlist mode the track and sign-up pages redirect to the waitlist (proxy.ts), so they are
 *  left out until the programme is open. */
export default function sitemap(): MetadataRoute.Sitemap {
  const open = WAITLIST_MODE ? [] : ["/tracks/grc-101", "/tracks/grc-301", "/tracks/grc-501", "/signup"];
  return ["", "/features", "/waitlist", "/universities", "/team", ...open, ...LEGAL_LINKS.map(([, href]) => href)].map((path) => ({
    url: `${SITE_URL}${path}`,
    priority: path === "" ? 1 : 0.5,
  }));
}
