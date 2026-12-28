"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import s from "./faq.module.css";

export interface FaqEntry {
  q: string;
  a: string;
}

/** Questions beside a stack of answer sheets; on a phone each answer opens under its question (faq.module.css). */
export function Faq({ items }: { items: FaqEntry[] }) {
  const [open, setOpen] = useState(0);
  const id = useId();
  const n = items.length;
  // Wide screens always have a sheet in front, so there the open question stays open.
  const pick = (i: number) => setOpen(i === open && !window.matchMedia("(min-width: 64rem)").matches ? -1 : i);
  return (
    <ol className={`${s.list} mt-12`}>
      {items.map((item, i) => {
        const isOpen = open === i;
        const d = (i - Math.max(open, 0) + n) % n;
        return (
          <li key={item.q} className={s.row}>
            <button type="button" onClick={() => pick(i)} aria-expanded={isOpen} aria-controls={`${id}${i}`} className={`${s.q} focus-ring rounded-sm`}>
              <span className="flex-1">{item.q}</span>
              <span className={s.sign}><Icon name="plus" size={18} strokeWidth={2.2} className="lg:hidden" /><Icon name="chevronRight" size={18} strokeWidth={2.2} className="max-lg:hidden" /></span>
            </button>
            <div id={`${id}${i}`} inert={!isOpen} data-open={isOpen || undefined} data-far={d > 3 || undefined} className={s.a} style={{ "--d": d } as React.CSSProperties}>
              <div className={s.in}>
                <div aria-hidden className={`${s.top} font-display`}>{item.q}</div>
                <p style={{ textWrap: "pretty" }}>{item.a}</p>
                <div aria-hidden className={s.foot}>{i + 1} of {n}</div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
