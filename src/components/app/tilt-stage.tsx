"use client";

import type { PointerEvent } from "react";
import { useMotionValue, useSpring, useTransform } from "framer-motion";
import { DEPTH, useMedia } from "@/components/landing/use-media";

const SPRING = { stiffness: 160, damping: 20, mass: 0.6 };

/**
 * The pointer's tilt, on a spring, `deg` degrees at the edge. Spread `on` on what the pointer crosses and give `style`
 * to the motion element that turns. Still on phones, touch and reduced motion. The pointer's place is a ratio of two
 * screen measures, so the app's CSS zoom does not enter into it.
 */
export function useTilt(deg: number) {
  const live = useMedia(DEPTH);
  const x = useSpring(useMotionValue(0), SPRING);
  const y = useSpring(useMotionValue(0), SPRING);
  const rotateY = useTransform(x, [-1, 1], [-deg, deg]);
  const rotateX = useTransform(y, [-1, 1], [deg * 0.85, deg * -0.85]);
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
    y.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
  };
  const onPointerLeave = () => { x.set(0); y.set(0); };
  return { on: live ? { onPointerMove, onPointerLeave } : {}, style: live ? { rotateX, rotateY } : undefined };
}
