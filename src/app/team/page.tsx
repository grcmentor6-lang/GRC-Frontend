import type { Metadata } from "next";
import { Nav, SiteFooter } from "@/components/landing/chrome";
import { SiteFx } from "@/components/landing/site-fx";
import { TEAM } from "@/components/landing/team";
import { TeamGrid } from "@/components/landing/team-grid";
import s from "@/components/landing/site.module.css";
import t from "./team.module.css";

export const metadata: Metadata = {
  title: "Team | GRC Mentor",
  description: "The people behind grcmentor, helping people become job-ready GRC professionals through real work.",
};

export default function TeamPage() {
  return (
    <div className={`site-zoom night min-h-screen ${s.page}`}>
      <SiteFx />
      <Nav active="/team" />
      <main>
        <header className={t.hero}>
          {/* The whole team in a slow ring behind the words. Their names are in the list below. */}
          <div aria-hidden className={t.ring} style={{ "--n": TEAM.length } as React.CSSProperties}>
            {TEAM.map(([slug], i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={slug} src={`/team/${slug}.jpg`} alt="" width={440} height={440} style={{ "--k": i } as React.CSSProperties} />
            ))}
          </div>
          <div className={t.words}>
            <h1 className={`${s.h1} ${s.in}`}>The people behind grcmentor</h1>
            <p className={`${s.lead} ${s.in}`} style={{ "--i": 1, color: "#C9D4F3" } as React.CSSProperties}>The team helping people become job-ready GRC professionals through real work.</p>
          </div>
        </header>
        <section className={s.slab} style={{ marginBottom: "clamp(6px, 1.2vw, 20px)" }}>
          <div className={s.wrap}>
            <h2 data-decode className={s.h2}>Our team</h2>
            <TeamGrid />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
