"use client";

import { useEffect, useRef } from "react";
import { FEATURES_HTML } from "./content";

// Behaviour from the owner's grcmentor-features.html, run once against the static markup and torn
// down on leave (rAF, observers and the window listener would otherwise outlive the page).
export function FeaturesBody({ ctaHref }: { ctaHref: string }) {
  const ref = useRef<HTMLDivElement>(null);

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

    // badge explorer (content from the platform's Badges page)
    const IC: Record<string, string> = {
      search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
      shield: '<path d="M12 3 5 6v5c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6z"/><path d="M12 8v5M12 16h.01"/>',
      scale: '<path d="M12 4v16M7 20h10M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>',
      clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 13l2 2 4-4"/>',
      doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 15h5M10 18h3"/>',
      flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
      mega: '<path d="M3 10v4h4l6 4V6L7 10zM17 9a4 4 0 0 1 0 6"/>',
      link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
      check: '<circle cx="12" cy="12" r="7"/><path d="m9 12 2 2 4-4"/>',
    };
    const B: [string, string, string, string, string, string, string[]][] = [
      ["A", "Assessment & Analysis", "search", "#3B82F6", "Assessment and Analysis", "Assesses an ISMS against ISO/IEC 27001: the organisation's context, the baseline gap and maturity of clauses 4–10, the security policy, the asset inventory and a physical walkthrough, with a source for every finding.", ["F1.3", "F2.2", "T3.1", "T4.1", "T9.1"]],
      ["B", "Governance & Risk", "shield", "#473CCB", "Governance and Risk Management", "Keeps the risk register current: asset–threat–control chains, the risk treatment plan and acceptance request, and the measures that report ISMS performance to management.", ["T4.2", "T5.1", "T11.1"]],
      ["C1", "Regulatory Requirements", "scale", "#7D45EF", "Compliance and Regulatory Management", "Identifies what an ISMS must meet: the ISO/IEC 27000 family and an office's legal, privacy and continuity obligations, in an obligations register and a record of processing.", ["F1.2", "T8.2"]],
      ["C2", "Compliance Mapping & Audit", "clip", "#553FF8", "Compliance and Regulatory Management", "Maps risks to the 93 Annex A controls in a Statement of Applicability, plans an internal audit programme, raises nonconformities and answers a certification body's findings.", ["T5.2", "T11.2", "T12.2"]],
      ["D", "Process Documentation", "doc", "#28803C", "Design and Development", "Writes the ISMS documents others work from: the scope statement and process list, the RACI of ISMS roles, and the document-control block and mandatory-documents register.", ["F2.1", "T3.2", "T6.2"]],
      ["G", "Control Testing", "flask", "#0E7490", "Testing and Validation", "Tests controls and records each exception with its evidence: access rules, an incident tabletop, vulnerability-remediation SLAs, configuration baselines and a sample of changes.", ["T7.1", "T8.1", "T9.2", "T10.1", "T10.2"]],
      ["I", "Security Communication", "mega", "#BE185D", "Communication and Advisory", "Sets out the competence the ISMS needs, plans its communication and builds an awareness campaign for a named audience, with timing, channels and measures.", ["T6.1"]],
      ["L", "Third-Party Risk", "link", "#B45309", "Third-Party Risk Management", "Tiers suppliers, checks their contracts against a clause checklist and sets out who is responsible for what in cloud and supply-chain services.", ["T7.2"]],
      ["O", "Quality Assurance", "check", "#0F766E", "Quality Assurance", "Verifies that corrective actions are really closed, prepares the management-review pack and sets the roadmap to the next maturity level.", ["T12.1"]],
    ];
    const hex = (ic: string, c: string) =>
      `<svg viewBox="0 0 54 60" aria-hidden="true"><path d="M27 2 51 15.5v29L27 58 3 44.5v-29z" fill="#9BA3AE"/><path d="M27 7 46.5 18v24L27 53 7.5 42V18z" fill="#EEF0F3" stroke="${c}" stroke-width="2.2"/><g transform="translate(15 18)" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[ic]}</g></svg>`;
    const hexes = $("#hexes"), det = $("#exDetail");
    hexes.innerHTML = "";
    const pick = (i: number) => {
      $$(".hexbtn").forEach((x, j) => { x.setAttribute("aria-selected", String(j === i)); x.tabIndex = j === i ? 0 : -1; });
      const b = B[i], n = b[6].length;
      det.innerHTML = `<div class="fadeup"><h4>${b[1]}<small>BDG-${b[0]}</small></h4><p class="fam">${b[4]}</p><p class="desc">${b[5]}</p>
        <div class="earned"><span>Earned by</span>${b[6].map((t) => `<span class="chip">${t}</span>`).join("")}</div>
        <div class="rule">Earned when ${n === 1 ? "the task is" : n === 2 ? "both tasks are" : "all " + n + " tasks are"} submitted with a score of <strong>65+</strong>. Distinction: <strong>85+ average</strong>, no task below 75.</div></div>`;
    };
    B.forEach((b, i) => {
      const btn = document.createElement("button");
      btn.className = "hexbtn"; btn.type = "button"; btn.setAttribute("role", "tab");
      btn.innerHTML = hex(b[2], b[3]) + `<span>${b[1]}</span>`;
      btn.onclick = () => pick(i);
      btn.onkeydown = (e) => {
        const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
        if (d) { e.preventDefault(); const n = (i + d + B.length) % B.length; pick(n); (hexes.children[n] as HTMLElement).focus(); }
      };
      hexes.appendChild(btn);
    });
    const capr = document.createElement("div");
    capr.className = "cap-row";
    capr.innerHTML = "<b>★ GRC 101 Method Portfolio</b>Capstone, awarded automatically when all 9 badges are earned.";
    hexes.appendChild(capr);
    pick(0);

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
      <div className="lightbox" id="lb" role="dialog" aria-modal="true" aria-label="Screenshot preview">
        <button id="lbX" type="button" aria-label="Close">×</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img id="lbImg" alt="" />
      </div>
    </div>
  );
}
