"use client";

import { Icon } from "@/components/ui/icon";
import { useDesk } from "./desk-context";
import { dueDate, fmtDay, weekOpen } from "@/lib/desk/model";
import { weekDone } from "@/lib/desk-plan";

/**
 * "Start week N+1", shown once every task of `week` is submitted (owner, 2 Dec 2026). The next week is open by then
 * whatever the date (lib/desk-plan.ts weekReached); this is the way in, and it says that the due dates do not move.
 */
export function NextWeek({ week, className = "" }: { week: number; className?: string }) {
  const { desk, progress, start, openTask } = useDesk();
  const next = desk.order.find((id) => desk.tasks[id].week === week + 1);
  if (!next || !weekDone(desk, progress, week)) return null;
  const early = !weekOpen(week + 1, start);
  const kc = desk.weeks[week - 1]?.kc?.split(" ")[0];
  return (
    <div data-next-week={week + 1} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-[#BBE5C8] bg-[#F0FAF3] px-4 py-3 ${className}`}>
      <p className="min-w-0 text-[13.5px] leading-[1.5] text-[#14532D] [text-wrap:pretty]">
        <span className="font-semibold">Week {week} is complete.</span>{" "}
        {early
          ? `Week ${week + 1} is on the calendar for ${fmtDay(dueDate(start, week * 7))}, and you can start it now. Its due dates stay as planned.`
          : `Week ${week + 1} is open.`}
        {kc && ` If you have not taken ${kc} yet, it stays open for week ${week}.`}
      </p>
      <button type="button" onClick={() => openTask(next)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#15803D] px-4 text-[13px] font-semibold text-white transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-ring">
        Start week {week + 1} <Icon name="arrowRight" size={14} />
      </button>
    </div>
  );
}
