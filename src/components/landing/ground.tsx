import type { ReactNode } from "react";
import s from "./ground.module.css";

/** The public site's ground for a page that is one card: sign in, sign up, checkout, the waitlist, verify, 404. The
 *  vault's three rings turn slowly behind it. The pages keep their own markup; `night` recolours it (globals.css). */
export function Ground({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`site-zoom night ${s.ground}`}>
      <div aria-hidden className={s.rings}><i /><i /><i /></div>
      <div className={`${s.on} ${className}`}>{children}</div>
    </div>
  );
}
