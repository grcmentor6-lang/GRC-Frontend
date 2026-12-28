"use client";

import { Icon } from "@/components/ui/icon";
import { useDesk } from "./desk-context";
import { dueDate, fmtDay, weekOpen } from "@/lib/desk/model";
import { weekDone } from "@/lib/desk-plan";
import { attemptsOf, kcHash } from "@/lib/desk/kc";

/**
 * What comes after a week's last task (owner, 2 and 10 Dec 2026). First the week's knowledge check or exam: until it has
 * been taken once, this points there and "Start week N+1" is not shown. Then "Start week N+1": the next week is open by
 * then whatever the date (lib/desk-plan.ts weekReached); this is the way in, and it says that the due dates do not move.
 * ponytail: the order is in this banner only. Week N+1 is still reachable from the week tabs before the check is taken;
 * make the check a real gate in lib/desk-plan.ts if learners skip it.
 */
export function NextWeek({ week, className = "" }: { week: number; className?: string }) {
  const { desk, progress, start, openTask } = useDesk();
  const next = desk.order.find((id) => desk.tasks[id].week === week + 1);
  if (!next || !weekDone(desk, progress, week)) return null;
  const early = !weekOpen(week + 1, start);
  const kc = desk.weeks[week - 1]?.kc?.split(" ")[0];
  if (kc && attemptsOf(progress, kc).length === 0)
    return (
      <div data-next-check={kc} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-[#C7CBF5] bg-[#F5F6FF] px-4 py-3 ${className}`}>
        <p className="min-w-0 text-[13.5px] leading-[1.5] text-[#1E1B4B] [text-wrap:pretty]">
          <span className="font-semibold">Every task of week {week} is submitted.</span> Next is {kc}, which closes the week. Week {week + 1} comes after it.
        </p>
        <button type="button" onClick={() => { location.hash = kcHash(kc); }} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 text-[13px] font-semibold text-white transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-ring">
          {(progress.kc ?? {})[kc]?.live ? "Continue" : "Take"} {kc} <Icon name="arrowRight" size={14} />
        </button>
      </div>
    );
  return (
    <div data-next-week={week + 1} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-[#BBE5C8] bg-[#F0FAF3] px-4 py-3 ${className}`}>
      <p className="min-w-0 text-[13.5px] leading-[1.5] text-[#14532D] [text-wrap:pretty]">
        <span className="font-semibold">Week {week} is complete.</span>{" "}
        {early
          ? `Week ${week + 1} is on the calendar for ${fmtDay(dueDate(start, week * 7))}, and you can start it now. Its due dates stay as planned.`
          : `Week ${week + 1} is open.`}
      </p>
      <button type="button" onClick={() => openTask(next)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#15803D] px-4 text-[13px] font-semibold text-white transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-ring">
        Start week {week + 1} <Icon name="arrowRight" size={14} />
      </button>
    </div>
  );
}
