import type { Metadata } from "next";
import m from "@/components/landing/site-motion.module.css";
import { Nav, SiteFooter } from "@/components/landing/chrome";

export const metadata: Metadata = {
  title: "Team | GRC Mentor",
  description: "The people behind grcmentor, helping people become job-ready GRC professionals through real work.",
};

// From the owner's grcmentor-team-page.html (17 Dec 2026). Photo = public/team/<slug>.jpg, 440px square.
const TEAM: [slug: string, name: string, role: string][] = [
  ["ashish", "Ashish Sharma", "Founder"],
  ["subeer", "Subeer Mishra", "Head Compliance"],
  ["abdu", "Abdu Nafih", "Consultant"],
  ["rohit", "Rohit Sehrawat", "Assurance Service Lead"],
  ["arsh", "Arsh Mittal", "AI Engineer Lead"],
  ["yash", "Yash Rohatgi", "CX Products Lead"],
  ["asha", "Asha Singh", "GTM Lead"],
  ["priyanshi", "Priyanshi Arora", "Product specialist"],
  ["khushi", "Khushi", "Product specialist"],
  ["anshul", "Anshul Chutani", "AI Engineer"],
  ["shivraj", "Shivraj Choudhary", "AI Engineer"],
  ["sakshi", "Sakshi Vanjare", "System Engineer"],
  ["bharti", "Bharti Mali", "Software Engineer"],
  ["ritika", "Ritika Bhikonde", "System Engineer"],
  ["dikshika", "Dikshika Manker", "System Engineer"],
  ["neha", "Neha Alapati", "AI Developer"],
  ["anmol", "Anmol Gupta", "VAPT Engineer"],
  ["miriam", "Miriam", "Sales"],
  ["khder", "Khder", "Sales"],
];

export default function TeamPage() {
  return (
    <div className="site-zoom night min-h-screen">
      <Nav active="/team" />
      <div className="relative">
      <div aria-hidden className={`pointer-events-none !h-[520px] ${m.ruled}`} />
      <main className="relative max-w-[1140px] 2xl:max-w-[1500px] 3xl:max-w-[1760px] mx-auto px-6 pt-14 md:pt-20 pb-20">
        <header className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-white ring-1 ring-slate-200/70 text-[12px] font-medium text-slate-600 tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Our team
          </span>
          <h1 className="font-display mt-5 text-[36px] md:text-[52px] font-semibold tracking-[-0.035em] text-slate-900 leading-[1.06]" style={{ textWrap: "balance" }}>
            The people behind <span className="text-indigo-600">grcmentor</span>
          </h1>
          <p className="mt-4 max-w-xl text-[16px] md:text-[17px] text-slate-500 leading-relaxed tracking-tight" style={{ textWrap: "pretty" }}>
            The team helping people become job-ready GRC professionals through real work.
          </p>
        </header>
        <ul className="mt-12 md:mt-16 mx-auto max-w-[1060px] flex flex-wrap justify-center gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-12">
          {TEAM.map(([slug, name, role]) => (
            <li key={slug} className={`${m.deal} w-[150px] md:w-[184px] flex flex-col items-center text-center`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/team/${slug}.jpg`}
                alt={name}
                width={440}
                height={440}
                loading="lazy"
                className="w-[128px] h-[128px] md:w-[156px] md:h-[156px] rounded-full object-cover bg-slate-100 ring-[3px] ring-indigo-600 ring-offset-4 ring-offset-[#17153f]"
              />
              <span className="mt-4 text-[16.5px] md:text-[17.5px] font-semibold tracking-tight text-slate-900 leading-snug">{name}</span>
              <span className="mt-1 font-mono text-[11.5px] uppercase tracking-[0.04em] text-slate-500 leading-snug">{role}</span>
            </li>
          ))}
        </ul>
      </main>
      </div>
      <SiteFooter />
    </div>
  );
}
