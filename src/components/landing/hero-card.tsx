"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ControlCard } from "./control-card";
import type { FieldMode } from "./hero-field-gl";
import css from "./landing.module.css";
import { pointer } from "./pointer";
import { DEPTH, useMedia } from "./use-media";

// The hero's readable layer: one control as real text, set in depth with CSS 3D, tilted a few degrees by the mouse on
// a spring, with a light that follows it. It swings in once on load. Two blank cards behind it are the field every
// visitor sees; the WebGL field (hero-field-gl.tsx) adds the far distance on a desktop with a mouse.

const FieldGL = dynamic(() => import("./hero-field-gl"), { ssr: false });

/** The far field. Mounts only on a desktop with a fine pointer and motion allowed; otherwise nothing is loaded. */
export function HeroField({ mode }: { mode?: FieldMode }) {
  return useMedia(DEPTH) ? <FieldGL mode={mode} /> : null;
}

const SPRING = { stiffness: 90, damping: 18, mass: 0.6 };

export function HeroCard() {
  const live = useMedia(DEPTH);
  const px = useSpring(useMotionValue(0), SPRING);
  const py = useSpring(useMotionValue(0), SPRING);
  const rotateY = useTransform(px, [-1, 1], [-16, -8]);
  const rotateX = useTransform(py, [-1, 1], [8, 2]);
  const glareX = useTransform(px, [-1, 1], ["-45%", "45%"]); // the light on the card moves with the pointer
  const glareY = useTransform(py, [-1, 1], ["-45%", "45%"]);

  useEffect(() => {
    if (!live) return;
    // clientX over innerWidth: both are screen pixels, so the page's CSS zoom does not enter into it
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      px.set(pointer.x);
      py.set(pointer.y);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [live, px, py]);

  return (
    <div className={css.stage}>
      <motion.div className={css.tilt} style={live ? { rotateX, rotateY } : undefined}>
        {[2, 1].map((n) => (
          <div key={n} aria-hidden className={css.ghostCard} style={{ transform: `translate3d(${n * 34}px, ${n * -30}px, ${n * -150}px)`, opacity: 0.8 - n * 0.2 }}>
            <i style={{ width: "22%", height: 14 }} /><i style={{ width: "66%", height: 12 }} /><i style={{ width: "44%" }} /><i style={{ width: "80%" }} /><i style={{ width: "58%" }} />
          </div>
        ))}
        <ControlCard className={css.front} />
        <div aria-hidden className={css.glare}><motion.i style={{ x: glareX, y: glareY }} /></div>
      </motion.div>
    </div>
  );
}
