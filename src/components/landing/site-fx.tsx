"use client";

import { useEffect, useSyncExternalStore } from "react";

// What the public pages share in motion: the hero's "Pause motion" switch, and the effects of the owner's landing design
// that any element can ask for by attribute. data-decode: a heading resolves out of code letters, once. data-count: a
// number counts up, once. data-glow: a light follows the pointer. data-tilt: and it turns towards it.

let paused = false;
const subs = new Set<() => void>();
export function setPaused(v: boolean) {
  paused = v;
  document.documentElement.toggleAttribute("data-still", v);
  subs.forEach((f) => f());
}
/** Call `cb` whenever motion is switched off or on, here or in the visitor's system settings. */
export function onStill(cb: () => void) {
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  subs.add(cb);
  mq.addEventListener("change", cb);
  return () => { subs.delete(cb); mq.removeEventListener("change", cb); };
}
export const isStill = () => paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const usePaused = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => paused, () => false);

/** Local px per screen px: the public pages sit under a CSS zoom, so a rect and a style do not use the same ruler. */
export const scaleOf = (el: HTMLElement) => el.offsetWidth / (el.getBoundingClientRect().width || 1) || 1;

const LETTERS = "abcdefghjkmnprstuvxyz0123456789/<>#+=";

/** Both effects only ever change the value of the text node React made, never the node, so React can still own it. */
function decode(h: HTMLElement) {
  const n = h.firstChild;
  if (!n || n.nodeType !== 3 || h.childElementCount) return;
  const text = n.nodeValue!, t0 = performance.now(), length = Math.min(620, 260 + text.length * 9);
  h.setAttribute("aria-label", text);
  h.style.minHeight = `${h.offsetHeight}px`;
  const step = (now: number) => {
    const p = isStill() ? 1 : (now - t0) / length;
    if (p >= 1) { n.nodeValue = text; h.style.minHeight = ""; return; }
    const at = Math.floor(p * (text.length + 7));
    n.nodeValue = [...text].map((c, i) => (i < at - 7 || c === " " ? c : i < at ? LETTERS[(Math.random() * LETTERS.length) | 0] : "\u00a0")).join("");
    requestAnimationFrame(step);
  };
  step(t0);
}
function count(el: HTMLElement) {
  const n = el.firstChild!, text = n.nodeValue!, end = parseInt(text.match(/\d+/)![0], 10), t0 = performance.now();
  const step = (now: number) => {
    const p = isStill() ? 1 : Math.min(1, (now - t0) / 1100);
    n.nodeValue = text.replace(/\d+/, String(Math.round(end * (1 - (1 - p) ** 4)))); // keeps "$" and "hrs"
    if (p < 1) requestAnimationFrame(step);
  };
  step(t0);
}

export function SiteFx() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      io.unobserve(target);
      if (!isStill()) (target.hasAttribute("data-count") ? count : decode)(target as HTMLElement);
    }), { threshold: 0.5 });
    document.querySelectorAll("[data-decode],[data-count]").forEach((e) => io.observe(e));

    const at = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>("[data-glow]") ?? null;
    const move = (e: PointerEvent) => {
      const g = e.pointerType !== "touch" && at(e.target);
      if (!g) return;
      const b = g.getBoundingClientRect(), k = scaleOf(g), x = e.clientX - b.left, y = e.clientY - b.top;
      g.style.setProperty("--mx", `${x * k}px`);
      g.style.setProperty("--my", `${y * k}px`);
      if (g.hasAttribute("data-tilt") && !isStill()) {
        g.style.setProperty("--ry", `${((x / b.width - 0.5) * 16).toFixed(1)}deg`);
        g.style.setProperty("--rx", `${((0.5 - y / b.height) * 12).toFixed(1)}deg`);
      }
    };
    const out = (e: PointerEvent) => {
      const g = at(e.target);
      if (g && !g.contains(e.relatedTarget as Node)) ["--mx", "--my", "--rx", "--ry"].forEach((p) => g.style.removeProperty(p));
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerout", out);
    return () => { io.disconnect(); document.removeEventListener("pointermove", move); document.removeEventListener("pointerout", out); };
  }, []);
  return null;
}
