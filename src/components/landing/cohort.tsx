"use client";

import { useEffect, useRef } from "react";
import { isStill, onStill } from "./site-fx";
import s from "./site.module.css";

/** A cohort as points of light: they drift in, pass the one answer key in the middle and leave in order (owner's landing
 *  design). Canvas 2D, only while in view, one still frame when motion is off. */
export function Cohort() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext("2d")!;
    const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const dots = Array.from({ length: 300 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2), s: 0.7 + 0.6 * rnd(i, 3), r: rnd(i, 4), hit: 0 }));
    const glow = (c: string) => {
      const o = document.createElement("canvas"), g = o.getContext("2d")!;
      o.width = o.height = 32;
      const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      ([[0, "ff"], [0.22, "cc"], [0.4, "40"], [1, "00"]] as const).forEach(([at, a]) => r.addColorStop(at, c + a));
      g.fillStyle = r;
      g.fillRect(0, 0, 32, 32);
      return o;
    };
    const before = glow("#7468d8"), after = glow("#c4bbff");
    let T = 0, last = 0, raf = 0, seen = false, flash: { y: number; a: number }[] = [];

    const draw = (dt: number) => {
      const w = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5);
      if (!w) return;
      if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(H * d); }
      cx.setTransform(d, 0, 0, d, 0, 0);
      cx.clearRect(0, 0, w, H);
      T += dt;
      const gate = w * 0.5;
      cx.globalCompositeOperation = "lighter";
      for (const p of dots.slice(0, w < 700 ? 130 : 300)) {
        let was = p.x;
        p.x += dt * 0.062 * p.s;
        if (p.x > 1.02) { p.x -= 1.04; p.hit = 0; was = p.x; }
        const x = p.x * w, loose = H / 2 + (p.y - 0.5) * H * 0.86 + Math.sin(T * 0.9 + p.r * 9 + p.x * 9) * 9, lane = ((Math.floor(p.y * 9) + 0.5) / 9) * H * 0.8 + H * 0.1;
        let k = Math.max(0, Math.min(1, (x - gate * 0.62) / (gate * 0.38)));
        k = k * k * (3 - 2 * k);
        const y = loose * (1 - k) + lane * k, ok = x >= gate;
        if (ok && was * w < gate) { p.hit = 1; flash.push({ y, a: 1 }); }
        p.hit = Math.max(0, p.hit - dt * 1.6);
        const size = (ok ? 13 : 10) + p.hit * 24;
        cx.globalAlpha = Math.max(0, Math.min(1, Math.min(x / 60, (w - x) / 60) + 0.05));
        cx.drawImage(ok ? after : before, x - size / 2, y - size / 2, size, size);
        if (ok) { cx.globalAlpha *= 0.16; cx.fillStyle = "#a79bff"; cx.fillRect(x - 26 * p.s, y - 0.6, 26 * p.s, 1.2); }
      }
      cx.globalAlpha = 1;
      const g = cx.createLinearGradient(gate - 26, 0, gate + 26, 0);
      g.addColorStop(0, "rgba(99,80,255,0)"); g.addColorStop(0.5, "rgba(167,155,255,.42)"); g.addColorStop(1, "rgba(99,80,255,0)");
      cx.fillStyle = g;
      cx.fillRect(gate - 26, 0, 52, H);
      cx.fillStyle = "#f1eeff";
      cx.beginPath(); cx.roundRect(gate - 1.5, 0, 3, H, 1.5); cx.fill();
      flash = flash.filter((f) => {
        f.a -= dt * 2.4;
        if (f.a <= 0) return false;
        cx.globalAlpha = f.a;
        cx.drawImage(after, gate - 30, f.y - 9, 60, 18);
        return true;
      });
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = "source-over";
    };
    const loop = (now: number) => {
      raf = 0;
      if (!seen) return;
      draw(last ? Math.min(0.05, (now - last) / 1000) : 0.016);
      last = now;
      if (!isStill()) raf = requestAnimationFrame(loop);
    };
    const kick = () => { last = 0; if (!raf && seen) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; kick(); });
    io.observe(cv);
    const off = onStill(kick);
    return () => { seen = false; cancelAnimationFrame(raf); io.disconnect(); off(); };
  }, []);
  return <canvas ref={ref} role="img" aria-label="Hundreds of points of light, one for each student, stream through the same check and come out in order" className={s.cohort} />;
}
