"use client";

import { useSyncExternalStore } from "react";

/** A media query as state. False on the server and on first paint, so the still page is what gets prerendered. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Desktop, motion allowed: the only case that gets pinned or staged scroll scenes. Must match landing.module.css. */
export const STAGED = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";
/** WebGL and pointer tilt also want a real mouse: phones, touch and reduced motion keep the still version. */
export const DEPTH = `${STAGED} and (hover: hover) and (pointer: fine)`;
