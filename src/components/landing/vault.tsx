"use client";

import { useEffect, useRef, useState } from "react";
import { AccountLink } from "./account-cta";
import { isStill, onStill, setPaused, usePaused } from "./site-fx";
import s from "./site.module.css";

// The vault lock from the owner's landing design: an 11 second film loop of three rings, Governance, Risk and
// Compliance, turning until they line up and the lock opens. It is laid out so the lock stands beside the words on a wide
// screen and in `gap` below them on a narrow one, and it turns a little towards the pointer. It only plays in view.
const LOOP = 11;

/** 0 to 3: how many rings have lined up at this moment of the loop (3 = open). */
export function phaseAt(time: number) {
  const c = (time + 7.2) % LOOP;
  return c >= 8.3 ? 0 : c > 6.05 ? 3 : c > 4.9 ? 2 : c > 4.3 ? 1 : 0;
}

function Vault({ gap, onPhase, label }: { gap?: React.RefObject<HTMLElement | null>; onPhase?: (p: number) => void; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tell = useRef(onPhase);
  useEffect(() => { tell.current = onPhase; });

  useEffect(() => {
    const host = ref.current!, v = host.querySelector("video")!, area = host.parentElement!;
    v.muted = true; // React does not reliably render it, and only a muted film may start by itself
    let seen = false, raf = 0, mx = 0, my = 0, tx = 0, ty = 0, sway = 0, was = -1;

    const lay = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const aspect = w / h;
      let H: number, x: number, y: number, mask = "none";
      if (aspect > 1.25 && w > 1100) {
        H = Math.min(Math.max(h, w / 2), h * 1.12) * 1.03;
        const want = w / 2 + 0.301 * h * Math.min(1.3, aspect / 1.65) + Math.max(0, 1300 - w) * 0.35;
        x = Math.max(w - 2 * H + H * 0.012, Math.min(want - 1.365 * H, -H * 0.012));
        if (2 * H < w * 1.02) { x = w - 2 * H + H * 0.012; mask = "linear-gradient(90deg,transparent,#000 24%)"; }
        y = (h - H) / 2;
      } else {
        const g = gap?.current, b = host.getBoundingClientRect(), k = w / b.width;
        const r = g && g.clientHeight > 40 ? g.getBoundingClientRect() : b;
        H = Math.min(r.height * k, w) / 0.74;
        x = w / 2 - 1.322 * H;
        y = (r.top - b.top + r.height / 2) * k - 0.512 * H;
        mask = `radial-gradient(circle at 66.1% 51.2%,#000 ${(H * 0.37).toFixed(0)}px,transparent ${(H * 0.56).toFixed(0)}px)`;
      }
      Object.assign(v.style, { width: `${2 * H}px`, height: `${H}px`, left: `${x}px`, top: `${y}px`, transformOrigin: "66.1% 51.2%", maskImage: mask, webkitMaskImage: mask });
    };
    const tick = () => {
      raf = 0;
      if (!seen) return;
      const still = isStill();
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      if (!still) sway += 0.012;
      v.style.transform = `perspective(1500px) rotateY(${(mx * 6 + Math.sin(sway) * 1.6).toFixed(2)}deg) rotateX(${(my * 4 + Math.sin(sway * 0.7) * 0.9).toFixed(2)}deg) scale(1.07)`;
      const p = still ? 3 : phaseAt(v.currentTime);
      if (p !== was) tell.current?.((was = p));
      if (!still) raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      if (seen && !isStill()) v.play().catch(() => {});
      else v.pause();
      if (seen && !raf) raf = requestAnimationFrame(tick);
    };
    const steer = (e: PointerEvent) => {
      if (e.pointerType === "touch" || isStill()) return;
      const b = area.getBoundingClientRect();
      tx = ((e.clientX - b.left) / b.width - 0.5) * 2;
      ty = (0.5 - (e.clientY - b.top) / b.height) * 2;
    };
    const level = () => { tx = ty = 0; };

    const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync(); }, { rootMargin: "80px" });
    io.observe(host);
    const ro = new ResizeObserver(lay);
    ro.observe(host);
    if (gap?.current) ro.observe(gap.current);
    const off = onStill(sync);
    area.addEventListener("pointermove", steer);
    area.addEventListener("pointerleave", level);
    return () => {
      seen = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); off();
      area.removeEventListener("pointermove", steer);
      area.removeEventListener("pointerleave", level);
    };
  }, [gap]);

  return (
    <div ref={ref} className={s.film} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <video src="/landing/vault.mp4" poster="/landing/vault.webp" muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden disablePictureInPicture />
    </div>
  );
}

const LAMPS = ["Governance", "Risk", "Compliance"];

export function Hero({ ctaHref }: { ctaHref: string }) {
  const gap = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(0);
  const paused = usePaused();
  return (
    <section className={s.hero}>
      <Vault gap={gap} onPhase={setPhase} label="A steel vault lock with three rings named Governance, Risk and Compliance. The rings turn until their slots line up and the lock opens." />
      <div className={s.heroText}>
        <h1 className={`${s.h1} ${s.in} max-w-[560px]`}>Learn to secure a company from the inside.</h1>
        <p className={`${s.in} mt-[22px] max-w-[455px] text-[clamp(17px,1.5vw,20px)] text-[#C9D4F3]`} style={{ "--i": 1, textWrap: "pretty" } as React.CSSProperties}>
          Become a job-ready GRC professional through real work. From anywhere in the world, you practise on tasks for simulated organisations, each checked automatically, with human and AI mentors. You build skills aligned to industry standards and mapped to the roles you want.
        </p>
        <div className={`${s.in} mt-7 flex flex-wrap gap-3.5`} style={{ "--i": 2 } as React.CSSProperties}>
          <AccountLink href={ctaHref} className={s.btn}>{ctaHref === "/waitlist" ? "Enrol now" : "Start GRC 101"}</AccountLink>
          <a href="#tracks" className={`${s.btn} ${s.quiet}`}>Explore tracks</a>
        </div>
        <div ref={gap} aria-hidden className={s.gap} />
        <div className={`${s.lamps} ${s.in}`} style={{ "--i": 3 } as React.CSSProperties}>
          {LAMPS.map((t, k) => (
            <span key={t} className={s.lamp} data-on={phase > k || undefined}><i aria-hidden />{t}</span>
          ))}
          <button type="button" onClick={() => setPaused(!paused)} className={`${s.btn} ${s.quiet} !min-h-11 !px-[18px] !py-2 !text-[15px] !font-medium`}>
            {paused ? "Play motion" : "Pause motion"}
          </button>
        </div>
      </div>
    </section>
  );
}

/** The closing: the same lock again, beside the last call to action. */
export function Close({ children }: { children: React.ReactNode }) {
  return (
    <section className={s.shut}>
      <Vault />
      <div aria-hidden className={s.veil} />
      <div className={s.wrap} style={{ paddingBlock: "clamp(90px, 11vw, 170px)" }}>{children}</div>
    </section>
  );
}
