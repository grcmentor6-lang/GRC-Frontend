"use client";

import { useMemo } from "react";
import { Ctx, useDesk } from "@/components/desk/desk-context";
import { PartHead, RowWork, Work, stepCopy, stepInTool, thenLabel, thenOf } from "@/components/desk/how-to";
import { StepInstruction } from "@/components/desk/step-text";
import { StepMain, StepText, StepWork, doneWhen } from "@/components/desk/tool-modal";
import type { Step, Task } from "@/lib/desk/model";
import { stepKey } from "@/lib/desk/progress";

/**
 * One step as the mentee met it: the desk's own instruction, question, table and forms, holding what they saved. A step
 * worked in a tool's window is stacked here (what it asked, the table, then the rest), so a wide table has the page.
 * Nothing of the step is drawn by the portal itself: a second drawing drifts from the desk with every change to it.
 * The result comes before the table: a mentor reads what was wrong first, then where.
 */
export function StepView({ task, s }: { task: Task; s: Step }) {
  const ctx = useDesk();
  const here = useMemo(() => ({ ...ctx, here: { task: task.id, n: s.n } }), [ctx, task.id, s.n]);
  const { desk, progress } = ctx;
  const inTool = stepInTool(desk, task, s);
  const pick = s.kind === "pick";
  const detail = pick || inTool ? "" : stepCopy(s).detail;
  return (
    <Ctx.Provider value={here}>
      <div className="mentee-view bg-white">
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
