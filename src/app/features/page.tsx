import type { Metadata } from "next";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import s from "@/components/landing/site.module.css";
import { SiteFx } from "@/components/landing/site-fx";
import { FeaturesBody } from "./features-client";
import "./features.css";

export const metadata: Metadata = {
  title: "Features | GRC Mentor",
  description: "grcmentor features: simulated engagements, scored tasks, method badges, an auto-synced CV and a verifiable certificate.",
};

// site-zoom: same scale and container as the landing, universities and legal pages, so they line up.
export default function FeaturesPage() {
  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <Nav active="/features" />
      <FeaturesBody ctaHref={CTA_HREF} />
      <SiteFooter />
      <SiteFx />
    </div>
  );
}
