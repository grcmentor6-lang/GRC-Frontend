"use client";

import { BandFact, Block, PageBand } from "@/components/app/page-band";
import { ProgramTabs } from "@/components/app/program-tabs";

import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { Card, Bar } from "@/components/ui/primitives";
import { DVerb } from "@/components/ui/dverb";
import { CAREER_LADDER, CAREER_PROGRAMS, type CareerProgram } from "@/lib/career";
import { useAuth } from "@/components/auth/auth-provider";
import { Grc101Profile } from "@/components/career/grc101-profile";

const CR_FW: Record<string, string> = {
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  violet: "bg-violet-50 text-violet-700 ring-violet-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-800 ring-amber-100",
};

// Skill state — zero-progress users see everything "upcoming"; per-user acquisition arrives with grading (Phase 4).
const SKILL_STATE = {
  acquired: { label: "Acquired", icon: "check" as IconName, cls: "bg-emerald-50 text-emerald-600 ring-emerald-100", txt: "text-emerald-600" },
  developing: { label: "Developing", icon: "play" as IconName, cls: "bg-indigo-50 text-indigo-600 ring-indigo-100", txt: "text-indigo-600" },
  upcoming: { label: "Upcoming", icon: "minus" as IconName, cls: "bg-slate-50 text-slate-300 ring-slate-200", txt: "text-slate-400" },
};

function Head({ icon, action, children }: { icon: IconName; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3.5">
      <div className="flex items-center gap-2">
        <Icon name={icon} size={14} className="text-slate-400" />
        <h3 className="text-[13px] font-semibold text-slate-500">{children}</h3>
      </div>
      {action}
    </div>
  );
}

function CareerLadder({ program }: { program: CareerProgram }) {
  const byRung: Record<number, CareerProgram> = {};
  CAREER_PROGRAMS.forEach((p) => (byRung[p.level.rung] = p));
  const selRung = program.level.rung;
  const fillPct = (selRung / (CAREER_LADDER.length - 1)) * 100;
  return (
    <Card>
      <Head icon="chart" action={<span className="text-[11px] text-slate-400">progression across GRC 101 → 501</span>}>Career trajectory</Head>
      <div className="relative pt-7 pb-1 px-2">
        <div className="absolute left-2 right-2 top-[44px] h-1 rounded-full bg-slate-100" />
        <div className="absolute left-2 top-[44px] h-1 rounded-full bg-indigo-500 transition-all duration-700" style={{ width: `calc((100% - 16px) * ${fillPct / 100})` }} />
        <div className="relative grid grid-cols-5">
          {CAREER_LADDER.map((rung, i) => {
            const prog = byRung[i];
            const isSel = prog && prog.id === program.id;
            const reached = i <= selRung;
            return (
              <div key={rung.label} className="flex flex-col items-center text-center px-1">
                <div className="h-5 mb-1.5 flex items-center">
                  {prog && <span className={`font-mono text-[10px] font-semibold tracking-tight ${isSel ? "text-indigo-600" : "text-slate-400"}`}>{prog.code}</span>}
                </div>
                {prog ? (
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center ring-2 transition-all ${isSel ? "bg-indigo-600 ring-indigo-200 scale-110" : reached ? "bg-indigo-500 ring-indigo-100" : "bg-white ring-slate-200"}`}>
                    {reached ? <Icon name={isSel ? "target" : "check"} size={13} className="text-white" strokeWidth={isSel ? 2 : 3} /> : <span className="w-2 h-2 rounded-full bg-slate-300" />}
                  </div>
                ) : (
                  <div className={`w-3 h-3 rounded-full ${reached ? "bg-indigo-400" : "bg-slate-200"}`} />
                )}
                <div className={`mt-2 text-[11.5px] font-medium tracking-tight leading-tight ${isSel ? "text-slate-900" : prog ? "text-slate-600" : "text-slate-400"}`}>{rung.label}</div>
                <div className="text-[10px] text-slate-400 tracking-tight leading-tight mt-0.5">{rung.sub}</div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function CareerSkills({ program }: { program: CareerProgram }) {
  const isAcquired = program.skillsMode === "acquired";
  return (
    <Card>
      <Head icon="bolt" action={<span className="text-[11px] text-slate-400 font-medium">{isAcquired ? "0 acquired" : `${program.skills.length} to develop`}</span>}>
        {isAcquired ? "Skills acquired" : "Skills you'll develop"}
      </Head>
      <div className="space-y-2">
        {program.skills.map((s, i) => {
          const st = SKILL_STATE.upcoming; // zero-progress; real state arrives with grading
          return (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center ring-1 shrink-0 ${st.cls}`}>
                <Icon name={st.icon} size={13} strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium tracking-tight text-slate-400">{s.label}</span>
                  {s.verb && <DVerb verbId={s.verb} />}
                </div>
                <div className="text-[11px] text-slate-400 tracking-tight truncate">{s.note}</div>
              </div>
              <span className={`text-[10.5px] font-medium shrink-0 ${st.txt}`}>{st.label}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function CareerCompetencies({ program }: { program: CareerProgram }) {
  return (
    <Card>
      <Head icon="target" action={<span className="text-[11px] text-slate-400">assessed when you begin</span>}>Assessed competencies</Head>
      <div className="space-y-3">
        {program.competencyLabels.map((label) => (
          <div key={label}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[12px] tracking-tight text-slate-400">{label}</span>
              <Icon name="history" size={12} className="text-slate-300" />
            </div>
            <Bar pct={0} tone="slate" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function CareerFrameworks({ program }: { program: CareerProgram }) {
  return (
    <Card>
      <Head icon="shield" action={<span className="text-[11px] text-slate-400 font-medium">{program.frameworks.length}</span>}>Frameworks & standards</Head>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {program.frameworks.map((f) => (
          <div key={f.label} className="rounded-xl ring-1 ring-slate-200 bg-white p-3 flex items-center gap-3">
            <span className={`w-9 h-9 rounded-lg flex items-center justify-center ring-1 ${CR_FW[f.tone] ?? CR_FW.indigo}`}><Icon name="shield" size={16} /></span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold tracking-tight text-slate-900 truncate">{f.label}</div>
              <div className="text-[10.5px] text-slate-400 tracking-tight truncate">{f.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CareerExpertise({ program }: { program: CareerProgram }) {
  return (
    <Card>
      <Head icon="layers">Expertise developed</Head>
      <div className="space-y-2.5">
        {program.expertise.map((e) => (
          <div key={e.title} className="flex gap-3 rounded-xl bg-slate-50/60 ring-1 ring-slate-200 p-3">
            <span className="w-9 h-9 rounded-lg bg-white ring-1 ring-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
              <Icon name={e.icon as IconName} size={17} />
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold tracking-tight text-slate-900">{e.title}</div>
              <div className="text-[11.5px] text-slate-500 tracking-tight leading-relaxed mt-0.5" style={{ textWrap: "pretty" }}>{e.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CareerRoles({ program }: { program: CareerProgram }) {
  return (
    <Card>
      <Head icon="briefcase">Roles this stage prepares you for</Head>
      <div className="flex flex-wrap gap-2">
        {program.roles.map((r) => (
          <span key={r} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-50/70 ring-1 ring-indigo-100 text-[12px] font-medium tracking-tight text-indigo-700">
            <Icon name="user" size={12} /> {r}
          </span>
        ))}
      </div>
    </Card>
  );
}

export default function CareerPage() {
  const [programId, setProgramId] = useState("grc101");
  // GRC 101 progress is the Working Desk's (steps done of all steps), reported by the profile below.
  const [deskPct, setDeskPct] = useState(0);
  const { user } = useAuth();
  const program = CAREER_PROGRAMS.find((p) => p.id === programId)!;
  const progress = program.status === "active" ? deskPct : 0;

  return (
    <div className="page-shell space-y-4">
      <PageBand
        title={program.title}
        top={<>
          <span className="text-[14px] text-[var(--stage-dim)]">{program.status === "active" ? "Currently enrolled" : "Locked, shown as a preview"}</span>
          <span className="sm:ml-auto"><ProgramTabs programs={CAREER_PROGRAMS} value={programId} onChange={setProgramId} variant="dark" /></span>
        </>}
        facts={<>
          <BandFact label={program.status === "active" ? "steps done" : "not started"} value={`${progress}%`} />
          <BandFact label={program.level.sub} value={program.level.label} />
        </>}
        object={
          // The three programmes as a staircase: the one on show is lit, and the first fills as its steps are done.
          <>{CAREER_PROGRAMS.map((p, i) => (
            <Block key={p.id} x={i * 78} w={78} d={90} h={46 + i * 46} tone={p.id === programId ? "steel" : "blank"} i={i}>
              <span className="block pt-2 text-center font-mono text-[11px] font-semibold text-white/90">{p.code.replace("GRC ", "")}</span>
            </Block>
          ))}</>
        }
      >
        <p>{program.tagline}</p>
        <p className="mt-1.5 text-[14px] text-[var(--stage-muted)]">{program.level.desc}</p>
      </PageBand>
      <CareerLadder program={program} />

      {/* GRC 101 shows what the programme itself develops; 301 and 501 have no content yet, so they
          keep the outline in lib/career. */}
      {program.id === "grc101" && user ? <Grc101Profile who={user.email} onProgress={setDeskPct} /> : (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          <CareerSkills program={program} />
          <CareerExpertise program={program} />
          <CareerRoles program={program} />
        </div>
        <div className="space-y-5">
          <CareerCompetencies program={program} />
          <CareerFrameworks program={program} />
        </div>
      </div>
      )}

      <div className="text-center text-[11px] text-slate-400 pt-2 pb-4">
        grcmentor · {program.code} · {program.title}
      </div>
    </div>
  );
}
