import type { Metadata } from "next";
import { CTA_HREF, Nav, SiteFooter } from "@/components/landing/chrome";
import { FeaturesBody } from "./features-client";
import "./features.css";

export const metadata: Metadata = {
  title: "Features | GRC Mentor",
  description: "grcmentor features: simulated engagements, scored tasks, method badges, an auto-synced CV and a verifiable certificate.",
};

export default function FeaturesPage() {
  return (
    <>
      <Nav active="/features" />
      <FeaturesBody ctaHref={CTA_HREF} />
      <SiteFooter />
    </>
  );
}
