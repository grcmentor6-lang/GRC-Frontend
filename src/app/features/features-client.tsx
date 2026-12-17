"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MethodMedal } from "@/components/badges/method-medal";
import { BADGES, CAPSTONE, DIST_AVG, DIST_MIN, PASS } from "@/lib/desk/badges";
import { FEATURES_HTML } from "./content";

// Behaviour from the owner's grcmentor-features.html, run once against the static markup and torn
// down on leave (rAF, observers and the window listener would otherwise outlive the page).
export function FeaturesBody({ ctaHref }: { ctaHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [explorer, setExplorer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const root = ref.current!;
    const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T & Element>(sel)! as unknown as T;
    const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as unknown as T[];
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // reveal on scroll
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.12 },
    );
    $$(".reveal").forEach((el) => io.observe(el));

    // screenshot montage (stands in for the intro video until one is supplied)
    const slides = $$(".slide"), bars = $$("#bars i");
    const cap = $("#capText"), playBtn = $<HTMLButtonElement>("#playBtn"), ccBtn = $<HTMLButtonElement>("#ccBtn"), player = $("#player");
    const PAUSE = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
    const PLAY = '<path d="M7 4.5v15l13-7.5z"/>';
    const DUR = 6000;
    let playing = !reduce, idx = 0, el = 0, t0 = performance.now(), raf = 0;
    const tick = (now: number) => {
      if (playing) {
        el += now - t0;
        if (el >= DUR) {
          el = 0;
          slides[idx].classList.remove("on");
          idx = (idx + 1) % slides.length;
          slides[idx].classList.add("on");
          cap.textContent = slides[idx].dataset.cap ?? "";
          bars.forEach((b, j) => (b.style.width = j < idx ? "100%" : "0"));
        }
        bars[idx].style.width = (el / DUR) * 100 + "%";
      }
      t0 = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const setPlay = (p: boolean) => {
      playing = p;
      playBtn.querySelector("svg")!.innerHTML = p ? PAUSE : PLAY;
      playBtn.setAttribute("aria-label", p ? "Pause slideshow" : "Play slideshow");
    };
    setPlay(playing);
    playBtn.onclick = () => setPlay(!playing);
    ccBtn.onclick = () => {
      const on = ccBtn.getAttribute("aria-pressed") !== "true";
      ccBtn.setAttribute("aria-pressed", String(on));
      player.classList.toggle("no-cc", !on);
    };

    // feature nav highlight
    const links = $$<HTMLAnchorElement>(".fnav a");
    const spy = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => {
          const on = a.hash === "#" + e.target.id;
          a.classList.toggle("active", on);
          if (on) a.parentElement!.parentElement!.scrollTo({ left: a.parentElement!.offsetLeft - 24, behavior: "smooth" });
        });
      }),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    $$(".feature").forEach((f) => spy.observe(f));

    // screen tabs
    const tabs = $$<HTMLButtonElement>(".tab");
    const sel = (t: HTMLButtonElement) => tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      root.querySelector("#" + x.getAttribute("aria-controls"))!.classList.toggle("on", on);
    });
    tabs.forEach((t, i) => {
      t.onclick = () => sel(t);
      t.onkeydown = (e) => {
        const d = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
        if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; sel(n); n.focus(); }
      };
    });

    // lightbox
    const lb = $("#lb"), lbImg = $<HTMLImageElement>("#lbImg");
    let last: HTMLElement | null = null;
    const open = (s: HTMLElement) => {
      const i = s.querySelector("img")!;
      lbImg.src = i.src; lbImg.alt = i.alt; last = s;
      lb.classList.add("open"); document.body.style.overflow = "hidden";
      $<HTMLButtonElement>("#lbX").focus();
    };
    const close = () => { lb.classList.remove("open"); document.body.style.overflow = ""; last?.focus(); };
    $$(".shot").forEach((s) => {
      s.onclick = () => open(s);
      s.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(s); } };
    });
    lb.onclick = (e) => { if (e.target !== lbImg) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && lb.classList.contains("open")) close(); };
    addEventListener("keydown", onKey);

    setExplorer(root.querySelector<HTMLElement>("#badgeExplorer"));

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      spy.disconnect();
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div ref={ref} className="fp">
      <main dangerouslySetInnerHTML={{ __html: FEATURES_HTML.replaceAll("__CTA__", ctaHref) }} />
      {explorer && createPortal(<BadgeExplorer />, explorer)}
      <div className="lightbox" id="lb" role="dialog" aria-modal="true" aria-label="Screenshot preview">
        <button id="lbX" type="button" aria-label="Close">×</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img id="lbImg" alt="" />
      </div>
    </div>
  );
}

// The nine method badges as the platform draws and describes them (lib/desk/badges.ts), shown as earned.
function BadgeExplorer() {
  const [i, setI] = useState(0);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const b = BADGES[i];
  const n = b.earn.length;
  const move = (e: React.KeyboardEvent, at: number) => {
    const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!d) return;
    e.preventDefault();
    const next = (at + d + BADGES.length) % BADGES.length;
    setI(next);
    btns.current[next]?.focus();
  };
  return (
    <>
      <div className="hexes" role="tablist" aria-label="Method badges">
        {BADGES.map((x, j) => (
          <button
            key={x.code}
            ref={(el) => { btns.current[j] = el; }}
            type="button"
            role="tab"
            className="hexbtn"
            aria-selected={j === i}
            tabIndex={j === i ? 0 : -1}
            onClick={() => setI(j)}
            onKeyDown={(e) => move(e, j)}
          >
            <MethodMedal badge={x} state="earned" size={48} />
            <span>{x.name}</span>
          </button>
        ))}
        <div className="cap-row">
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ flex: "none", background: "#fff", borderRadius: 8, padding: 3, display: "grid" }}><MethodMedal badge={CAPSTONE} state="earned" size={34} /></span>
            <span><b>{CAPSTONE.name}</b>Capstone, awarded automatically when all {BADGES.length} badges are earned.</span>
          </span>
        </div>
      </div>
      <div className="ex-detail" role="tabpanel" aria-live="polite">
        <div key={b.code} className="fadeup">
          <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
            <MethodMedal badge={b} state="earned" size={84} />
            <div>
              <h4>{b.name}<small>{b.code}</small></h4>
              <p className="fam">{b.family}</p>
            </div>
          </div>
          <p className="desc" style={{ marginTop: 12 }}>{b.can}</p>
          <div className="earned"><span>Earned by</span>{b.earn.map((t) => <span key={t} className="chip">{t}</span>)}</div>
          <div className="rule">
            Earned when {n === 1 ? "the task is" : n === 2 ? "both tasks are" : `all ${n} tasks are`} submitted with a score of <strong>{PASS}+</strong>. Distinction: <strong>{DIST_AVG}+ average</strong>, no task below {DIST_MIN}.
          </div>
        </div>
      </div>
    </>
  );
}
