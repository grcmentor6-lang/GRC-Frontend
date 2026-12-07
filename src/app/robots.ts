import type { MetadataRoute } from "next";
import { IS_PRODUCTION } from "@/lib/flags";
import { SITE_URL } from "@/lib/legal";

/** Production lets search engines read the public pages and keeps them out of the signed-in ones. Every other
 *  deployment (the testing site, a local run) asks not to be indexed at all, so it never competes with the real site. */
export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app/", "/mentor/", "/checkout", "/complete-profile", "/cv/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
