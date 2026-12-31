"use client";

import { useMemo, type ReactNode } from "react";
import { Ctx, useDesk, type DeskCtx } from "@/components/desk/desk-context";
import { useStepDash } from "@/components/desk/dash-strip";
import { PartHead, RowWork, Work, stepCopy, stepInTool, thenLabel, thenOf } from "@/components/desk/how-to";
import { StepChange } from "@/components/desk/step-change";
import { StepInstruction } from "@/components/desk/step-text";
import { StepMain, StepText, StepWork, doneWhen } from "@/components/desk/tool-modal";
import { Icon } from "@/components/ui/icon";
import { effectOf } from "@/lib/desk/dash-effects";
import type { Step, Task } from "@/lib/desk/model";
import { stepKey } from "@/lib/desk/progress";
import { stepUses, type Here } from "@/lib/desk/tools";

/**
 * One step as the mentee met it: the desk's own instruction, question, table and forms, holding what they saved. A step
 * worked in a tool's window is stacked here (what it asked, the table, then the rest), so a wide table has the page.
 * Nothing of the step is drawn by the portal itself: a second drawing drifts from the desk with every change to it.
 * The result comes before the table: a mentor reads what was wrong first, then where.
 */
export function StepView({ task, s, ctxAt }: { task: Task; s: Step; /** The mentee's desk with a step in hand: what it opens is opened from that step. */ ctxAt: (at: Here) => DeskCtx }) {
  const here = useMemo(() => ctxAt({ task: task.id, n: s.n }), [ctxAt, task.id, s.n]);
  const { desk, progress } = here;
  const inTool = stepInTool(desk, task, s);
  const pick = s.kind === "pick";
  const detail = pick || inTool ? "" : stepCopy(s).detail;
  return (
    <Ctx.Provider value={here}>
      <div className="mentee-view bg-white">
        <StepTools task={task} s={s} inTool={inTool} />
        {effectOf(task.id, s.n) && <div className="px-4 pt-3.5"><StepChange task={task.id} n={s.n} where="row" /></div>}
        {inTool ? (
          <>
            <div className="px-4 pt-3.5">
              {pick ? (
                <>
                  <PartHead n={1} label="Decide" />
                  <Work task={task} s={s} readOnly bare />
                  <PartHead n={2} label={thenLabel(task, s)} />
                  <StepInstruction text={thenOf(s)} />
                </>
              ) : (
                <StepText s={s} />
              )}
            </div>
            <div className="px-4 pb-4 [&>*:first-child]:mt-3.5"><StepWork task={task} s={s} readOnly /></div>
            <div className="border-t border-[#DDE1E8]"><StepMain task={task} s={s} toolKey={s.key} /></div>
          </>
        ) : (
          <div className="px-4 pb-4 pt-3.5">
            {detail && <StepInstruction text={detail} className="mb-3.5 max-w-[78ch]" />}
            <RowWork task={task} s={s} readOnly />
          </div>
        )}
        {!pick && (
          <p className="border-t border-[#E9ECF1] px-4 py-2.5 text-[13px] text-[#3F4757]">
            <strong className="font-semibold text-[#111827]">Done when</strong> {doneWhen(desk, progress, task, s)}{progress.done[stepKey(task.id, s.n)] ? "" : ". Not done yet"}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}

/** What the step is worked in and reads from, each opening as the mentee had it. What the step uses, not a record of clicks: the desk keeps none. */
function StepTools({ task, s, inTool }: { task: Task; s: Step; inTool: boolean }) {
  const { desk, openTool } = useDesk();
  const shown = useStepDash();
  const dash = effectOf(task.id, s.n) ? null : shown; // its before and after panel, just under this, opens it
  const own = inTool ? s.key!.split("#")[0] : null;
  const reads = [...new Set(stepUses(task, s.n))].filter((k) => k !== own);
  const chip = (key: string, label: string, icon: "grid" | "chart") => (
    <button key={key} type="button" onClick={() => openTool(key)} className="focus-ring inline-flex items-center gap-1.5 rounded-md border border-[#C9CED8] bg-white px-2.5 py-1 text-left text-[13px] font-medium text-[#111827] transition-colors hover:border-[#8A93A3] hover:bg-[#F7F8FA] pointer-coarse:min-h-11">
      <Icon name={icon} size={14} className="shrink-0 text-[#5B6474]" />{label}
    </button>
  );
  const named = (k: string) => `${desk.sections[k.split("|")[0]]?.t ?? k.split("|")[0]} › ${k.split("|")[1]}`;
  const groups: [string, ReactNode[]][] = [["Done in", own ? [chip(own, named(own), "grid")] : []], ["Reads from", reads.map((k) => chip(k, named(k), "grid"))], ["Dashboard", dash ? [chip(`dash|${dash.def.id}`, dash.def.name, "chart")] : []]];
  if (!groups.some(([, x]) => x.length)) return null;
  return (
    <div data-step-tools className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#E9ECF1] px-4 py-2.5 text-[13px] text-[#3F4757]">
      {groups.filter(([, x]) => x.length).map(([label, x]) => <div key={label} className="flex flex-wrap items-center gap-2"><span>{label}</span>{x}</div>)}
    </div>
  );
}
