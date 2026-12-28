"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useTilt } from "@/components/app/tilt-stage";
import m from "./site-motion.module.css";

/** Stands its child in perspective and turns it a few degrees towards the pointer, on a spring. Still on touch,
 *  phones and reduced motion. The child is not measured through the turn: it sizes itself from its own width. */
export function Tilt({ children, deg = 5, className = "" }: { children: ReactNode; deg?: number; className?: string }) {
  const tilt = useTilt(deg);
  return (
    <div {...tilt.on} className={`${m.scene} ${className}`}>
      <motion.div style={tilt.style}>{children}</motion.div>
    </div>
  );
}
