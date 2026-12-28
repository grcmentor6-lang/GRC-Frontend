"use client";

import dynamic from "next/dynamic";
import { DEPTH, useMedia } from "./use-media";

const GL = dynamic(() => import("./control-floor-gl"), { ssr: false });

/** The floor of controls behind a section. Phones, touch and reduced motion never load it: the ruled ground stays. */
export function ControlFloor({ mode }: { mode?: "hero" | "close" }) {
  return useMedia(DEPTH) ? <GL mode={mode} /> : null;
}
