"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import { cubicBezier } from "framer-motion";
import { Icon, type IconName } from "@/components/ui/icon";
import { appZoom } from "@/lib/zoom";
import { ACTION, Marked, sentences } from "@/components/desk/step-text";
import { markSeen, seen, useProgress } from "@/lib/desk/progress";
import { storeFor } from "@/lib/desk/progress-sync";
import type { R } from "@/lib/desk/clear-spot";

/** One numbered instruction on a guide card: a bold lead phrase ("Read the highlighted row first"), then one or two
 *  plain sentences. Every string is set by `Marked` (step-text.tsx): documents amber, buttons as buttons, paths tinted, codes as chips. */
export type GuideItem = {
  lead: string;
  text?: string;
  /** Where the answer branches, side by side under the text: the first case in green (the one that settles it),
   *  the rest neutral. E.g. [{ when: "If Yes", then: "Stop: …" }, { when: "If No", then: "The next question …" }]. */
  fork?: { when: string; then: string }[];
  /** "stop": the closing move (a tick in a green disc); "default": the fallback when nothing else applies (dark disc). */
  mark?: "stop" | "default";
};
/** A box under the list: "avoid" (amber) for where learners commonly go wrong, "unsure" (indigo) for where to look
 *  when stuck, "note" (grey) for anything else worth knowing. */
export type GuideTip = { kind: "avoid" | "unsure" | "note"; text: string };

export type TourStep = {
  title: string;
  /** The card's intro line (or its whole text, when it needs no list). Same markup as `GuideItem`. */
  body: string;
  /** The numbered instructions, drawn as the design's step rail. Only where a card holds more than one action. */
  steps?: GuideItem[];
  tips?: GuideTip[];
  /** Icon shown in the card header — match it to the highlighted section's own icon. */
  icon?: IconName;
  /** Resolve the element to spotlight at the moment the step runs (so conditional/responsive targets work). */
  getEl: () => HTMLElement | null;
  /** Side-effect before measuring — e.g. expand a collapsed panel or reveal a HUD. */
  onEnter?: () => void;
  /** Skip this step when its target isn't on the page — for sections a given user's data doesn't
   *  render (a locked track has no stats, no org cards). Waits briefly, then moves on. */
  optional?: boolean;
  /** Live content rendered under the body — for a step that's better tried than described. The card
   *  already stops click propagation, so anything in here is interactive. */
  demo?: React.ReactNode;
  /** A "do it" step: the mentee performs the action on the lit element (it stays clickable through
   *  the hole) and the tour moves on by itself once this returns true. No Next button is shown; a
   *  cursor tapping the target shows what to do, and `doIt` says it to a screen reader. */
  waitFor?: () => boolean;
  doIt?: string;
  /** A "do it" step the mentee finishes in their own time (typing a value): Next is shown but stays
   *  disabled until this returns true, and the cursor points at the target meanwhile. */
  nextWhen?: () => boolean;
  /** While Next is locked: one line per cell that holds a value that is not the one asked for ("Type holds Regulatory.
   *  Choose Statutory."). Empty cells are not listed: the numbered lines already say what goes in them. */
  wrong?: () => string[];
  /** A second thing the step needs in view and live — the screen a value is copied from. Its
   *  top-level layer is raised over the dim for the step, rather than cut a second hole. Where it sits in the
   *  target's own layer (a note beside the table, in the same modal) there is no layer to raise: a second
   *  hole is cut for it instead, so the rule and the cell it fills are lit together. */
  alsoShow?: () => HTMLElement | null;
  /** Where the do-it cursor taps, when that is not the middle of the lit area: a lit block that
   *  explains a field, whose middle would land the cursor on the explanation instead of the field. */
  pointAt?: () => HTMLElement | null;
  /** Its part is done already (a job of the step the learner has finished): passed over at once. */
  skip?: () => boolean;
  /** The learner leaves the tour here to work, and the parent's `onAway` starts it again when they are back: a
   *  selector for a "do it" step that opens another window (the Inbox, a Tech Lab), the tour ending once it opens and
   *  resuming when it closes; or a test for a step whose Next hands over the screen (a sheet to fill), resuming once
   *  it holds. */
  away?: string | (() => boolean);
  /** On a phone, the card takes at most half the screen and its middle scrolls: for a long card that waits for a value,
   *  which otherwise fills the screen and covers the cell it waits for with Next locked (tester, 25 Nov 2026). Opt-in,
   *  so no other card moves. */
  low?: boolean;
  /** On a phone, the card never lies over any of the lit area, not only the cell pointed at: for a chart read as a whole. */
  clear?: boolean;
};

type Side = "top" | "bottom" | "left" | "right" | "float";
type Box = { top: number; left: number; width: number; height: number };
type Pos = { side: Side; top: number; left: number; arrow: number };

const GAP = 12; // tooltip ↔ target
const MARGIN = 14; // tooltip ↔ viewport edge
const PAD = 6; // spotlight padding around target
const TIP_W = 360;
const OFFSCREEN: Box = { top: -9999, left: -9999, width: 0, height: 0 }; // sentinel: no target → plain full-screen dim, no hole

/** Angles of the click sparks around the cursor's tip — clear of the 20–80° wedge its body covers. */
const SPARKS = [100, 150, 200, 250, 300, 350];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Eat a click on the dimmed part of the page — never let it reach what's underneath, and never
 *  treat it as a skip. The hole in the blocker is the one place clicks still land. */
const swallow = (e: React.MouseEvent) => e.stopPropagation();

/** What the card has to keep off, beside the lit target itself. */
type Keep = {
  /** A window raised over the dim for the step: it sits above the card's layer, so a card on it loses its Next button. */
  raised: Box | null;
  /** The step's second thing (`alsoShow`), wherever it sits: the screen a value is read from. */
  also: Box | null;
  /** The part of the target the step points at (`pointAt`): the cell being filled. */
  focus: Box | null;
  /** What else the learner works with while the card is up: the step panel's live controls and an open toolbar menu
   *  (laptop, 26 Nov 2026: the card sat on the step panel's Check button and on the menu beside it). Kept off where
   *  there is a clear place, like `also`. */
  soft?: Box[];
  /** Page controls floating over the tour's own layer (the "Ask your mentor" button, the knowledge check's pill): a card
   *  under one loses whatever sits there, its Next or Got it included (sweep, 30 Nov 2026: F1.1 step 3's last card had
   *  its Got it under Ask your mentor). Never covered, like `focus`. */
  over?: Box[];
  /** The floating window the target is in: where it has no clear place beside the target, the card goes beside the window,
   *  level with the target, its arrow across the window's edge. */
  holder?: Box | null;
};

/** The page's own controls that float over the guide's layer (z 70), found by their data attributes. */
// ponytail: a fixed list of the two such controls today; a new fixed control above z 70 has to be added here.
export const OVER_TOUR = '[data-ask="open"], [data-kc="pill"]';

/** The area two boxes share. */
const overlap = (a: Box, b: Box | null) =>
  b ? Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top)) : 0;

/**
 * Where the card goes: the first place, nearest the target first, that covers none of what the step is about (the lit
 * target, the screen kept live beside it, the cell pointed at). Tried in order: the four sides of the target (below,
 * above, right, left; beside first for a tall one), then of the cell pointed at, each also below and above at either
 * end, then the half of the screen away from the target, then the four corners.
 *
 * Where every place covers something (a tall card over a wide table row on a short screen: owner, 23 Nov 2026, T4.1
 * step 5, the card sat on the Redline cell it said to type in), the cell pointed at and a raised window are never
 * covered, and of the rest the place that covers least is taken (the nearest, where two cover the same).
 *
 * With no target at all, dead-centre. Returns the arrow's cross-axis offset.
 */
export function place(r: Box | null, th: number, zoom: number, keep: Keep = { raised: null, also: null, focus: null }): Pos {
  // `r` and `th` are already in the page's own (zoomed) pixels; the viewport is not, so divide.
  const vw = window.innerWidth / zoom;
  const vh = window.innerHeight / zoom;
  const cx = (vw - TIP_W) / 2;
  const fitX = (left: number) => clamp(left, MARGIN, vw - TIP_W - MARGIN);
  const fitY = (top: number) => clamp(top, MARGIN, vh - th - MARGIN);
  // No target (the welcome card): nothing to keep in view, so centre it.
  if (!r) return { side: "float", top: fitY((vh - th) / 2), left: cx, arrow: 0 };
  const card = (p: { top: number; left: number }): Box => ({ top: p.top, left: p.left, width: TIP_W, height: th });
  // The target with its breathing room: a card squeezed against it by the screen's edge counts as on it, so a side
  // with the full gap is taken first.
  const g = GAP - 1;
  const lit: Box = { top: r.top - g, left: r.left - g, width: r.width + 2 * g, height: r.height + 2 * g };
  // What a place must never cover, and what it covers of the rest. A card's own area is far under HARD.
  const HARD = 1e7;
  const hard = (p: Pos) => overlap(card(p), keep.focus) + overlap(card(p), keep.raised) + (keep.over ?? []).reduce((n, b) => n + overlap(card(p), b), 0);
  const cost = (p: Pos) => HARD * hard(p) + overlap(card(p), keep.also) + overlap(card(p), lit) + (keep.soft ?? []).reduce((n, b) => n + overlap(card(p), b), 0);
  // Beside a box, kept on screen: centred on it, or level with its start (-1) or end (1) when above or below.
  // Pushed back onto the box by the screen's edge, it has no side to put an arrow on.
  const at = (a: Box, s: Exclude<Side, "float">, align: -1 | 0 | 1 = 0): Pos => {
    const along = s === "top" || s === "bottom";
    const top = fitY(s === "bottom" ? a.top + a.height + GAP : s === "top" ? a.top - GAP - th : a.top + a.height / 2 - th / 2);
    const left = fitX(s === "right" ? a.left + a.width + GAP : s === "left" ? a.left - GAP - TIP_W : align < 0 ? a.left : align > 0 ? a.left + a.width - TIP_W : a.left + a.width / 2 - TIP_W / 2);
    const arrow = along ? clamp(a.left + a.width / 2 - left, 18, TIP_W - 18) : clamp(a.top + a.height / 2 - top, 18, th - 18);
    return { side: overlap(card({ top, left }), a) ? "float" : s, top, left, arrow };
  };
  // Floating, the half of the screen away from what the step points at (T6.1 step 8: the first account's Type at the
  // top of Sheet 4, read with its facts under it on a phone).
  const mid = keep.focus ? keep.focus.top + keep.focus.height / 2 : r.top + r.height / 2;
  const float: Pos = { side: "float", top: mid > vh / 2 ? MARGIN : fitY(vh - th - 24), left: cx, arrow: 0 };
  // A tall target (a whole file) has no room above or below, but often has beside it.
  const sides: Exclude<Side, "float">[] = r.height > vh * 0.7 ? ["right", "left", "bottom", "top"] : ["bottom", "top", "right", "left"];
  const all: Exclude<Side, "float">[] = ["bottom", "top", "right", "left"];
  const ends = (a: Box) => (["bottom", "top"] as const).flatMap((s) => [at(a, s, -1), at(a, s, 1)]);
  const mx = r.left + r.width / 2, my = r.top + r.height / 2;
  const corners = [MARGIN, fitY(vh)].flatMap((top) => [MARGIN, fitX(vw)].map((left): Pos => ({ side: "float", top, left, arrow: 0 })))
    .sort((a, b) => Math.hypot(a.left + TIP_W / 2 - mx, a.top + th / 2 - my) - Math.hypot(b.left + TIP_W / 2 - mx, b.top + th / 2 - my));
  const beside = keep.holder
    ? (["right", "left"] as const).map((s): Pos => {
        const top = fitY(r.top + r.height / 2 - th / 2);
        const left = fitX(s === "right" ? keep.holder!.left + keep.holder!.width + GAP : keep.holder!.left - GAP - TIP_W);
        return { side: s, top, left, arrow: clamp(r.top + r.height / 2 - top, 18, th - 18) };
      })
    : [];
  const tries: Pos[] = [
    ...sides.map((s) => at(r, s)),
    ...ends(r),
    ...beside,
    ...(keep.focus ? [...all.map((s) => at(keep.focus!, s)), ...ends(keep.focus)] : []),
    float,
    ...corners,
  ];
  const costs = tries.map(cost);
  const least = Math.min(...costs);
  if (least === 0) return tries[costs.indexOf(0)];
  // Nowhere is clear: the place that covers least (owner, 1 Dec 2026: a card beside the cell sat on the row's other
  // columns, the ones it described). `tries` runs nearest first, so of two that cover the same the nearer is taken.
  return tries[costs.indexOf(least)];
}

/** How a phone card is drawn: whole, as a title line and its buttons, or that line docked to the bottom edge. */
export type Fit = "full" | "compact" | "dock";
/** At or under this width (CSS px) the card spans the screen, so "beside the target" is never a place. */
export const PHONE_W = 700;

/**
 * Where a card goes on a phone, where it spans the screen and so can only sit above or below what it points at. It never
 * covers that: the side away from it first (above a target in the lower half, below otherwise), then the other side;
 * whole if it fits there, else as one line and its buttons. Each box of `keep` is tried in turn (the lit target, then
 * the cell pointed at inside it). Where nothing fits, the short card docks to the bottom edge and the caller scrolls the
 * target up above it (learners dragged the card aside up to three times to reach options and rows: li101 task reports,
 * 26 Nov 2026). Never on a window raised over the card's layer (`raised`), which would take its buttons.
 */
export function phonePlace(keep: Box[], vw: number, vh: number, fullH: number, compactH: number, raised: Box | null = null, over: Box[] = []): { pos: Pos; fit: Fit } {
  const left = Math.max(MARGIN, Math.min((vw - TIP_W) / 2, vw - TIP_W - MARGIN));
  for (const t of keep) {
    const sides = t.top + t.height / 2 > vh / 2 ? (["top", "bottom"] as const) : (["bottom", "top"] as const);
    for (const [fit, h] of [["full", fullH], ["compact", compactH]] as const) {
      for (const side of sides) {
        const top = side === "top" ? t.top - GAP - h : t.top + t.height + GAP;
        const c = { top, left, width: TIP_W, height: h };
        if (top < MARGIN || top + h > vh - MARGIN || overlap(c, raised) || over.some((b) => overlap(c, b))) continue;
        return { pos: { side, top, left, arrow: clamp(t.left + t.width / 2 - left, 18, TIP_W - 18) }, fit };
      }
    }
  }
  // A floating control sits in the only clear place beside the target (the mentor button, above the toolbar's Learn): the
  // card goes above that control, rather than dock onto the very button it asks the learner to press.
  for (const t of keep) for (const [fit, h] of [["full", fullH], ["compact", compactH]] as const) for (const b of over) {
    const c = { top: b.top - GAP - h, left, width: TIP_W, height: h };
    if (c.top >= MARGIN && b.top < t.top && ![t, raised, ...over].some((x) => overlap(c, x))) return { pos: { side: "float", top: c.top, left, arrow: 0 }, fit };
  }
  // Docked above any floating control at the bottom edge, so its buttons stay clickable.
  const dock = over.reduce((t, b) => (overlap({ top: t, left, width: TIP_W, height: compactH }, b) ? Math.min(t, b.top - GAP - compactH) : t), vh - compactH - MARGIN);
  return { pos: { side: "float", top: dock, left, arrow: 0 }, fit: "dock" };
}

/**
 * The part of an element the mentee can actually see: its box cut to every ancestor that clips
 * (a scrolling pane, a modal body) and to the viewport. A tall target (the whole Onboarding record file)
 * runs on below its pane's edge; lighting its full box lit whatever sat under that edge, the toolbar
 * included, and put the card's arrow on nothing.
 */
function visibleRect(el: HTMLElement | null): { top: number; left: number; width: number; height: number } | null {
  if (!el) return null;
  return shownPart(el) ?? el.getBoundingClientRect(); // wholly out of view: keep the real box so it is scrolled to
}

/** `visibleRect`'s cut, or null when none of the element shows (clipped away by its pane, or off screen). */
function shownPart(el: HTMLElement): { top: number; left: number; width: number; height: number } | null {
  let r = el.getBoundingClientRect();
  // A wrapper with no box of its own (display: contents, the dashboard's numbers): what is in it is what shows.
  if (!r.width && !r.height) { const inside = document.createRange(); inside.selectNodeContents(el); r = inside.getBoundingClientRect(); }
  let top = r.top, left = r.left, right = r.right, bottom = r.bottom;
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    const clips = (v: string) => v !== "visible";
    if (!clips(cs.overflowX) && !clips(cs.overflowY)) continue;
    const c = n.getBoundingClientRect();
    if (clips(cs.overflowY)) { top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
    if (clips(cs.overflowX)) { left = Math.max(left, c.left); right = Math.min(right, c.right); }
  }
  top = Math.max(top, 0); left = Math.max(left, 0);
  bottom = Math.min(bottom, window.innerHeight); right = Math.min(right, window.innerWidth);
  if (bottom <= top || right <= left) return null;
  return { top, left, width: right - left, height: bottom - top };
}

const inView = (r: DOMRect) => r.top >= 64 && r.bottom <= window.innerHeight - 16 && r.height < window.innerHeight;

/** How far a table's sticky left column (the row's name, kept in view as the table scrolls sideways) covers a cell's
 *  left edge: a cell slid under it is in its pane by its box, but the sticky cell is what shows there. */
function stickyLeft(el: HTMLElement): number {
  const td = el.closest("td, th");
  if (!td?.parentElement || getComputedStyle(td).position === "sticky") return -Infinity;
  let edge = -Infinity;
  for (const c of td.parentElement.children) if (c !== td && getComputedStyle(c).position === "sticky") edge = Math.max(edge, c.getBoundingClientRect().right);
  return edge;
}

/**
 * Bring an element all the way into view sideways, in every pane that scrolls across (a register wider than its
 * window), clear of a sticky left column. Instant, and only on the X axis, so it never fights the smooth vertical
 * scroll the step starts. Owner, 30 Nov 2026: in a register that scrolls sideways the pointer and the hole drifted onto
 * another cell.
 */
type Rect = { top: number; left: number; width: number; height: number };
/** The target with the part under the step's second window (`alsoShow`, a document floating beside the table) cut off,
 *  so the lit box never runs underneath that window: it lights what shows of the row, next to the window. Only an edge
 *  the window covers from end to end is cut; a window sitting in the middle of the target leaves it as it is. */
export function clearOfWindow<T extends Rect>(t: T | null, w: { top: number; left: number; right: number; bottom: number } | null): T | Rect | null {
  if (!t || !w) return t;
  const right = t.left + t.width, bottom = t.top + t.height, GAP = 6;
  if (w.right <= t.left || w.left >= right || w.bottom <= t.top || w.top >= bottom) return t;
  if (w.top <= t.top && w.bottom >= bottom) {
    if (w.left <= t.left && w.right < right) return { top: t.top, left: w.right + GAP, width: right - w.right - GAP, height: t.height };
    if (w.right >= right && w.left > t.left) return { top: t.top, left: t.left, width: w.left - GAP - t.left, height: t.height };
  }
  if (w.left <= t.left && w.right >= right) {
    if (w.top <= t.top && w.bottom < bottom) return { top: w.bottom + GAP, left: t.left, width: t.width, height: bottom - w.bottom - GAP };
    if (w.bottom >= bottom && w.top > t.top) return { top: t.top, left: t.left, width: t.width, height: w.top - GAP - t.top };
  }
  return t;
}

/** Whether the learner can see enough of `pt` to click it: not cut away by a pane that scrolls, nor under something of
 *  the target's own (a bar that sticks to the top of its window). */
function reachable(pt: HTMLElement, target: HTMLElement): boolean {
  const part = shownPart(pt);
  if (!part || part.height < Math.min(44, pt.getBoundingClientRect().height - 2)) return false;
  const hit = document.elementsFromPoint(part.left + part.width / 2, part.top + part.height / 2).find((n) => !n.closest("[data-guide-tour]"));
  return !hit || pt.contains(hit) || hit.contains(pt) || !target.contains(hit);
}

/** Inside the target, scrolls to the thing pointed at when it does not show there: the Sign button at the foot of a
 *  letter taller than the screen, or a button scrolled away in a window's own pane (owner, 29 Dec 2026: the dashboard's
 *  After treatment was cut off on a laptop, so the cursor was nowhere). */
export function revealY(pt: HTMLElement | null, target: HTMLElement | null, smooth = true) {
  if (!pt || !target || pt === target || !target.contains(pt)) return;
  if (reachable(pt, target)) return;
  pt.scrollIntoView({ block: "center", behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
}

export function revealX(el: HTMLElement | null) {
  if (!el) return;
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n).overflowX;
    // Only a pane the learner can scroll: one clipped `hidden` (the app shell) is never shifted sideways.
    if ((o !== "auto" && o !== "scroll") || n.scrollWidth <= n.clientWidth) continue;
    const c = n.getBoundingClientRect(), r = el.getBoundingClientRect();
    // Boxes are measured as painted (under the desk's CSS zoom), widths and scrolling in the pane's own pixels: `k`
    // turns one into the other, and keeps a vertical scrollbar out of the room.
    const k = c.width / n.offsetWidth;
    const lo = Math.max(c.left, stickyLeft(el)), hi = c.left + n.clientWidth * k;
    const d = sidewaysBy(lo, hi, r.left, r.right);
    if (d) n.scrollLeft += d / k;
    // Also where the cell showed already: a card's own scrollIntoView, or the row before, may have left a column cut.
    // Stopped on a column's edge, not part-way through one: the tail of a column cut by the sticky row name read as stray
    // text beside it ("tion" by OBL-REG, T8.2 step 3, 1 Dec 2026). The first column starting in the room moves to its start.
    const heads = [...(el.closest("table")?.querySelectorAll<HTMLElement>("thead th") ?? [])].filter((h) => getComputedStyle(h).position !== "sticky").map((h) => h.getBoundingClientRect().left);
    const snap = colSnap(lo, heads, el.getBoundingClientRect().left);
    if (snap) n.scrollLeft += snap / k;
  }
}

/** How far a pane scrolls sideways to show [left, right] in its room [lo, hi] (right of a sticky column): 0 when it
 *  shows already; wider than the room, its start at the room's start; else centred in the room. */
export const sidewaysBy = (lo: number, hi: number, left: number, right: number) =>
  left >= lo - 1 && right <= hi + 1 ? 0 : right - left > hi - lo ? left - lo : (left + right) / 2 - (lo + hi) / 2;

/** How much further a pane scrolls so that a column starts at the room's start `lo`: the distance to the first column
 *  edge at or after it, as long as that edge is not past the cell being shown (`cellLeft`). 0 when one is there already. */
export const colSnap = (lo: number, heads: number[], cellLeft: number) => {
  const next = heads.filter((x) => x >= lo - 1 && x <= cellLeft + 1).sort((a, b) => a - b)[0];
  return next === undefined || next - lo < 1 ? 0 : next - lo;
};

/** The cursor tip's x on a cell's shown span [left, right], clear of a sticky column's edge: null when under 4px of it
 *  shows, since a tip there would sit on the next cell. */
export const tipX = (left: number, right: number, sticky: number) => {
  const l = Math.max(left, sticky);
  return right - l < 4 ? null : (l + right) / 2;
};

/** Where the cursor's tip goes, in viewport pixels: the middle of the part of `el` that shows (cut to its panes and
 *  clear of a sticky column). Null when none of it shows, or when something else is on top there (a reference window
 *  raised beside the table, with the cell scrolled under it): a cursor drawn there would sit on something else. */
function tipOn(el: HTMLElement): { left: number; top: number } | null {
  const part = shownPart(el);
  if (!part) return null;
  const x = tipX(part.left, part.left + part.width, stickyLeft(el));
  if (x === null) return null;
  const y = part.top + part.height / 2;
  // ponytail: hidden, not chased: a cell the learner scrolls away or under a window loses its cursor until they bring it back.
  const hit = document.elementsFromPoint(x, y).find((n) => !n.closest("[data-guide-tour]"));
  return hit && !el.contains(hit) && !hit.contains(el) ? null : { left: x, top: y };
}

/**
 * Freeze the page under the tour, and hand back the undo.
 *
 * Not `html { overflow: hidden }`: the app shell is `h-screen overflow-hidden` around a
 * `<main className="overflow-y-auto">`, and the desk nests another scroller inside that — so the
 * document does not scroll here and locking it would be a no-op that looked like a fix. Walk up
 * from the spotlit element instead and freeze whichever ancestors actually scroll.
 *
 * `overflow-y: hidden` rather than an event-blocker because it is the browser's own lock: it stops
 * the wheel, the trackpad, the scrollbar drag, the keyboard and middle-click autoscroll in one
 * property — while leaving programmatic scrolling alone, which is what the tour itself uses to
 * bring an off-screen target into view. Only the Y axis: a spotlit table that scrolls sideways
 * still does.
 *
 * Hiding a scrollbar widens the content by its width, so each frozen element takes that back as
 * padding — otherwise every step of the tour would shunt the page sideways and back.
 */
function freezeScroll(el: HTMLElement | null): () => void {
  const undo: (() => void)[] = [];
  const seen = new Set<Element>();
  const nodes: HTMLElement[] = [];
  for (let n = el; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === "auto" || o === "scroll" || o === "overlay") && n.scrollHeight > n.clientHeight) nodes.push(n);
  }
  // The document itself only when it really scrolls. Under the app's CSS `zoom` its offsetWidth and
  // clientWidth disagree by far more than a scrollbar, so "compensating" a root that never scrolled
  // added ~400px of padding and squeezed the whole desk (the toolbar lost its right-hand buttons).
  const root = document.scrollingElement;
  if (root instanceof HTMLElement && root.scrollHeight > root.clientHeight) nodes.push(root);

  for (const n of nodes) {
    if (seen.has(n)) continue;
    seen.add(n);
    const gap = n.offsetWidth - n.clientWidth; // 0 under overlay scrollbars — nothing to compensate
    const prevOverflow = n.style.overflowY;
    const prevPad = n.style.paddingRight;
    n.style.overflowY = "hidden";
    if (gap > 0) n.style.paddingRight = `${parseFloat(getComputedStyle(n).paddingRight || "0") + gap}px`;
    undo.push(() => { n.style.overflowY = prevOverflow; n.style.paddingRight = prevPad; });
  }
  return () => undo.forEach((f) => f());
}

/**
 * Raise the spotlit element over the page's own floating chrome, and hand back the undo.
 *
 * The hole in the dim is not a picture of the target — it is an unpainted region, showing whatever
 * happens to be topmost underneath it. So anything the page floats above the target shows through
 * the spotlight in its place. The case that bit: the reference-material windows
 * (`doc-windows.tsx`, portalled at z 55+) are dragged around freely and the step after "open the
 * reference material" spotlights the acceptance checklist, a z-20 HUD pinned top-right — exactly
 * where a reader is likely to have parked the window they just opened. The tour then dimmed the
 * page and lit up a sticky note.
 *
 * Lifting the target fixes the class, not the instance: whatever the step points at is on top for
 * as long as it is being pointed at. `position: relative` only where the element is static, since
 * z-index does nothing on an unpositioned box — and both properties are put back on the way out.
 */
// Over the reference windows and under the tour's own overlay. Those stack from 55, one per open
// window, so this leaves room for a dozen of them; the overlay itself is 70.
const LIFT_Z = 68;

function liftTarget(el: HTMLElement | null): () => void {
  if (!el) return () => {};
  const prevZ = el.style.zIndex;
  const prevPosition = el.style.position;
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.style.zIndex = String(LIFT_Z);
  return () => { el.style.zIndex = prevZ; el.style.position = prevPosition; };
}

/** What is read with a table cell being filled: its row, the column headings, and the worked example row where the
 *  table shows one (work-kinds.tsx marks it `data-worked`). */
export const readWith = (cell: HTMLElement | null): HTMLElement[] => {
  const tr = cell?.closest("tr");
  const table = tr?.closest("table");
  if (!tr || !table) return [];
  return [tr, table.querySelector<HTMLElement>("thead"), table.querySelector<HTMLElement>("tr[data-worked]")].filter((n): n is HTMLElement => !!n);
};

/** The cursor's tip, in the page's zoomed pixels: on the shown part of `pointAt` if the step names one (null while
 *  that is scrolled out of sight), else the middle of the lit box. Measured with the hole on every frame that moves,
 *  never at render: a register scrolled sideways moves the cell but not the hole, and nothing re-rendered, so the
 *  cursor stayed where the cell had been. */
function tapAt(s: TourStep, box: Box, z: number): { left: number; top: number } | null {
  if (box === OFFSCREEN) return null;
  const el = s.pointAt?.();
  if (!el) return { left: box.left + box.width / 2, top: box.top + box.height / 2 };
  const t = tipOn(el);
  return t && { left: t.left / z, top: t.top / z };
}

/** Raise an element's top-level layer (its child of <body>, e.g. a portalled window) over the tour's
 *  overlay, and hand back the undo. Only portalled layers: raising the app root would lift it all. */
function topLayer(el: Element | null | undefined): HTMLElement | null {
  let n = el as HTMLElement | null | undefined;
  while (n?.parentElement && n.parentElement !== document.body) n = n.parentElement;
  return n && n.parentElement === document.body ? n : null;
}

function raiseOver(el: HTMLElement | null | undefined, z = "71"): () => void {
  const layer = topLayer(el);
  if (!layer || getComputedStyle(layer).position !== "fixed") return () => {};
  const prev = layer.style.zIndex;
  layer.style.zIndex = z;
  return () => { layer.style.zIndex = prev; };
}

/** The desk's floating windows (float-window.tsx): parked sources and tools, which the learner opens and moves. */
const FLOAT_WIN = ".float-win";

/** A window over the step's target that the card did not ask for, put where it covers none of the target: the first spot
 *  along the screen's edges, or beside the target, that is clear of it. None clear: hidden for the card and shown again
 *  after it, so nothing in it is lost. The learner moved it there, so a move is kept; nothing is closed. */
function moveAside(win: HTMLElement, avoid: HTMLElement[]): () => void {
  const z = win.getBoundingClientRect().width / win.offsetWidth || 1;
  const rs: R[] = avoid.map((n) => { const b = n.getBoundingClientRect(); return { l: b.left / z - 8, t: b.top / z - 8, r: b.right / z + 8, b: b.bottom / z + 8 }; });
  const w = win.offsetWidth, h = win.offsetHeight, vw = window.innerWidth / z, vh = window.innerHeight / z;
  const xs = [12, vw - w - 12, ...rs.flatMap((r) => [r.l - w, r.r])];
  const ys = [win.offsetTop, 72, vh - h - 12, ...rs.flatMap((r) => [r.t - h, r.b])];
  const fits = xs.flatMap((x) => ys.map((y) => ({ x, y }))).filter((c) => c.x >= 0 && c.y >= 0 && c.x + w <= vw && c.y + h <= vh);
  const hits = (c: { x: number; y: number }, on: R[]) => on.some((r) => c.x < r.r && c.x + w > r.l && c.y < r.b && c.y + h > r.t);
  // Clear of the step panel too where there is room (its instruction and buttons), as float-window.tsx places a new window.
  const panel = document.querySelector('aside[aria-label^="Your work"]')?.getBoundingClientRect();
  const also = panel ? [...rs, { l: panel.left / z, t: panel.top / z, r: panel.right / z, b: panel.bottom / z }] : rs;
  const spot = fits.find((c) => !hits(c, also)) ?? fits.find((c) => !hits(c, rs));
  if (spot) {
    win.style.left = `${spot.x}px`;
    win.style.top = `${spot.y}px`;
    // A phone's layout pins the window's left edge with !important: there the move does not take, and it is hidden instead.
    if (Math.abs(win.offsetLeft - spot.x) < 2 && Math.abs(win.offsetTop - spot.y) < 2) return () => {};
  }
  const layer = win.parentElement ?? win;
  const prev = layer.style.visibility;
  layer.style.visibility = "hidden";
  return () => { layer.style.visibility = prev; };
}

/** A window moved clear of one cell where a spot on screen allows it: below the cell's row, above it, or to either side.
 *  On a short screen no spot is clear because the window is too tall (1280x620, T8.2 step 3 "One row, worked": the
 *  document covered the row's first columns): it is then made as tall as the room above or below the row allows
 *  (at least 150px) and docked there. Returns what puts its size and place back when the card ends. */
function nudgeOff(win: HTMLElement, cell: HTMLElement): () => void {
  const z = win.getBoundingClientRect().width / win.offsetWidth || 1;
  const c = cell.getBoundingClientRect();
  const [l, t, r, b] = [c.left / z - 12, c.top / z - 12, c.right / z + 12, c.bottom / z + 12];
  const w = win.offsetWidth, h = win.offsetHeight, vw = window.innerWidth / z, vh = window.innerHeight / z;
  const spots = [{ x: win.offsetLeft, y: b }, { x: win.offsetLeft, y: t - h }, { x: r, y: win.offsetTop }, { x: l - w, y: win.offsetTop }];
  const spot = spots.find((p) => p.x >= 0 && p.y >= 56 && p.x + w <= vw && p.y + h <= vh);
  if (spot) { win.style.left = `${spot.x}px`; win.style.top = `${spot.y}px`; return () => {}; }
  const below = vh - b - 12, above = t - 56;
  const room = Math.max(below, above);
  if (room < 150 || room >= h) return () => {};
  const prev = { top: win.style.top, height: win.style.height, minHeight: win.style.minHeight };
  win.style.height = `${Math.floor(room)}px`;
  win.style.minHeight = "0px";
  win.style.top = `${below >= above ? b : 56}px`;
  return () => { win.style.top = prev.top; win.style.height = prev.height; win.style.minHeight = prev.minHeight; };
}

/** Whatever sits on top of the step's target (its centre or a corner) and is not the tour's own overlay. A floating
 *  window the card did not ask for (`alsoShow`, or the window the target is in) is moved aside (moveAside); any other
 *  portalled layer goes behind for the step, so the hole shows the target and not the layer.
 *  Corners as well as the centre (owner, 1 Dec 2026: T6.2 step 7, the LI-Q window opened two cards before sat over the
 *  left of the A.5.37 row, clear of its centre, and the hole showed half a reference page). */
function clearCovering(s: TourStep): () => void {
  const point = s.pointAt?.() ?? null;
  const targets = [s.getEl(), point].filter((n): n is HTMLElement => !!n);
  const keep = new Set([s.alsoShow?.() ?? null, ...targets].map((n) => n?.closest(FLOAT_WIN)).filter(Boolean));
  const done = new Set<Element>();
  const undo: (() => void)[] = [];
  for (const el of targets) {
    const part = shownPart(el);
    if (!part) continue;
    const m = Math.min(6, part.width / 3, part.height / 3);
    const [l, t, r, b] = [part.left + m, part.top + m, part.left + part.width - m, part.top + part.height - m];
    for (const [x, y] of [[(l + r) / 2, (t + b) / 2], [l, t], [r, t], [l, b], [r, b]]) {
      // The topmost thing there that is not the tour's own dim and click-blockers.
      const stack = document.elementsFromPoint(x, y).filter((n) => !n.closest("[data-guide-tour]"));
      // A window under the target once it is lifted still shows through a target with no fill of its own (a decision's
      // block drawn over an open reference page, its text behind the options: walk, 1 Dec 2026, eleven decision steps).
      for (const n of stack) {
        const under = n.closest<HTMLElement>(FLOAT_WIN);
        if (under && !under.contains(el) && !keep.has(under) && !done.has(under)) { done.add(under); undo.push(moveAside(under, targets)); }
      }
      const hit = stack[0];
      if (!hit || el.contains(hit) || hit.contains(el)) continue;
      const win = hit.closest<HTMLElement>(FLOAT_WIN);
      if (win) {
        if (!keep.has(win) && !done.has(win)) { done.add(win); undo.push(moveAside(win, targets)); }
        // The window the card keeps open to read from (`alsoShow`), over the very cell the learner types in: moved off
        // that cell (F1.3 step 4 "Record yours" at 1280: SITL-ADD-16 sat on column A of the row), or off the row the card
        // lights (owner, 1 Dec 2026: T8.2 step 3 "One row, worked" at 1366, the document sat on the row's first columns).
        // It is never hidden: with no clear spot it stays, and the learner drags it.
        else if (keep.has(win) && !win.contains(el) && !done.has(win)) { done.add(win); undo.push(nudgeOff(win, el)); }
        continue;
      }
      // Never the target's own layer: mid-scroll the centre lands on a neighbouring row of the same list, and
      // sinking that layer sent the window under the step's modal (T4.1 step 1, SITL-POL-006 in the Policy Library).
      const layer = topLayer(hit);
      if (!layer || layer === topLayer(el) || done.has(layer)) continue;
      done.add(layer);
      undo.push(raiseOver(hit as HTMLElement, "1"));
    }
  }
  return () => undo.forEach((u) => u());
}

/**
 * Queue a walkthrough to run the moment its surface next mounts.
 *
 * Call this at the event that earns the walkthrough — finishing signup, setting a start date —
 * rather than leaving the tour to infer "first time" from storage. The two are not the same: signup
 * finishes on the checkout page, not the dashboard, and a mentee can reach either surface on a
 * device that has never seen them. The event is the fact; storage is only a guess about it.
 */
export const requestTour = (base: string) => {
  try {
    sessionStorage.setItem(`${base}.pending`, "1");
  } catch {
    // Storage unavailable — the "never seen on this device" path below still covers most cases.
  }
};

/** Closed in this tab where the saved record could not take it (read-only access): not offered again until a reload. */
const closedHere = new Set<string>();

/** Whether `useTourOnce` would run this walkthrough on this mount: queued, or not yet closed by this mentee. "Closed"
 *  lives in their saved desk record (`guides`), not the browser, so it follows them between devices and an emptied
 *  desk offers every guide again. Never due before that record has loaded. */
export function tourDue(base: string, who: string | null | undefined): boolean {
  if (!who) return false;
  let pending = false;
  try {
    pending = !!sessionStorage.getItem(`${base}.pending`);
  } catch { /* storage unavailable: only the record decides */ }
  const s = storeFor(who);
  return pending || (s.status === "ready" && !seen(who, base) && !closedHere.has(`${who}|${base}`));
}

/**
 * Auto-run a walkthrough: whenever one has been queued by `requestTour`, and otherwise the first
 * time a given mentee reaches this surface, on any device, until they close it (`tourDue`).
 * `ready` holds the run back until the data its first steps point at exists; nothing runs before the
 * mentee's saved record has loaded, since that is what says whether they have closed it.
 *
 * Fires at most once per mount, and deliberately registers no cleanup for the delay: the data these
 * tours wait on settles more than once, and cancelling on a dependency change would swallow the
 * single run. Marked as seen when it starts, not when it ends, so a mid-tour reload doesn't ambush
 * them again.
 */
export function useTourOnce(base: string, who: string | null | undefined, ready: boolean, start: () => void, delay = 600) {
  const fired = useRef(false);
  const { status } = useProgress(who ?? "");

  useEffect(() => {
    if (fired.current || !ready || status !== "ready" || !tourDue(base, who)) return;
    fired.current = true; // once per mount, whatever else changes
    const go = () => {
      // Not under a dialog the learner is reading (the desk's before and after, step-change.tsx): once it is closed.
      if (document.querySelector("dialog[open]")) return void setTimeout(go, 300);
      try {
        sessionStorage.removeItem(`${base}.pending`);
      } catch { /* consumed either way */ }
      start();
    };
    setTimeout(go, delay);
  }, [base, who, ready, status, delay, start]);
}

/** Record that a mentee has been through a walkthrough. Called when the tour closes — never when it
 *  merely starts. Marking on start means one silent failure to appear suppresses it forever, which
 *  is both a bad experience and impossible to retry without hand-editing storage. */
export const markTourSeen = (base: string, who: string | null | undefined) => {
  if (!who) return;
  closedHere.add(`${who}|${base}`);
  markSeen(who, base);
};

/**
 * One walkthrough on screen at a time. Tours that want to run queue in the order they asked; only the first
 * is drawn, and the others wait (their step held, nothing measured, frozen or lifted) until it closes or
 * unmounts. Two cards over one page — a step's row guide and the same guide restarted by a window it opened
 * (F1.2 step 5, 3 Nov 2026) — each with its own dim and hole, swallowed each other's clicks.
 */
let tourQueue: symbol[] = [];
const tourSubs = new Set<() => void>();
const subscribeTours = (f: () => void) => { tourSubs.add(f); return () => { tourSubs.delete(f); }; };
function useTourTurn(wants: boolean): boolean {
  const [id] = useState(() => Symbol("tour"));
  useEffect(() => {
    if (!wants) return;
    tourQueue = [...tourQueue, id];
    tourSubs.forEach((f) => f());
    return () => { tourQueue = tourQueue.filter((x) => x !== id); tourSubs.forEach((f) => f()); };
  }, [wants, id]);
  return useSyncExternalStore(subscribeTours, () => tourQueue[0] === id, () => false);
}

/**
 * A card's body as a list (owner, 11 Nov 2026: "text in the step guide is still not in bullets"): one item per
 * sentence. Numbered when two or more of them are actions in order, the explanations between them bulleted quietly;
 * bulleted otherwise, a one-sentence card included. Above a step rail (`intro`) it is always bulleted, so the rail
 * keeps the only numbers on the card.
 */
const line = (i: number) => ({ "--i": i }) as React.CSSProperties; // its turn in the stagger (.guide-line, globals.css)
function GuideLines({ body, intro }: { body: string; intro: boolean }) {
  const lines = sentences(body);
  if (!lines.length) return null;
  const acts = lines.map((l) => ACTION.test(l));
  const numbered = !intro && acts.filter(Boolean).length > 1;
  let n = 0;
  return (
    <ul className="mx-5 mt-3 flex flex-col gap-1.5">
      {lines.map((l, i) => (
        <li key={i} className="guide-line flex gap-2.5 text-[14px] leading-[1.6] text-[#374151]" style={{ textWrap: "pretty", ...line(i + 1) }}>
          {numbered && acts[i] ? (
            <span aria-hidden className="mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#4338CA] text-[10.5px] font-bold tabular-nums text-white">{++n}</span>
          ) : (
            <span aria-hidden className={`mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full ${numbered ? "mx-[6px] bg-[#C7CBF5]" : "bg-[#4338CA]"}`} />
          )}
          <span className="min-w-0"><Marked text={l} /></span>
        </li>
      ))}
    </ul>
  );
}

/** A rail step's lead or text, a fork outcome or a tip: one sentence inline, more as a list of its sentences. */
function Said({ text, as: As = "p", className = "" }: { text: string; as?: "p" | "div"; className?: string }) {
  const lines = sentences(text);
  if (lines.length < 2) return <As className={className} style={{ textWrap: "pretty" }}><Marked text={text} /></As>;
  return (
    <ul className={`flex flex-col gap-0.5 ${className}`}>
      {lines.map((l, i) => (
        <li key={i} className="flex gap-2" style={{ textWrap: "pretty" }}>
          <span aria-hidden className="mt-[0.6em] h-[5px] w-[5px] shrink-0 rounded-full bg-current opacity-50" />
          <span className="min-w-0"><Marked text={l} /></span>
        </li>
      ))}
    </ul>
  );
}

const TIP: Record<GuideTip["kind"], { box: string; icon: IconName; color: string; label: string }> = {
  avoid: { box: "bg-[#FFFAEB] text-[#78350F] border-[#F5E3B0]", icon: "alertTriangle", color: "text-[#B45309]", label: "Avoid:" },
  unsure: { box: "bg-[#F5F6FF] text-[#312E81] border-[#DFE2F5]", icon: "help", color: "text-[#4338CA]", label: "Unsure?" },
  note: { box: "bg-[#F8F9FB] text-[#374151] border-[#E3E5EA]", icon: "info", color: "text-[#6B7280]", label: "Note:" },
};

/** The card's structured content, drawn as `docs/redesign-guide/guide.html` does: a numbered rail with bold leads, a
 *  fork of outcome boxes where an answer branches, then the tip boxes. */
function GuideBody({ steps, tips, from }: Pick<TourStep, "steps" | "tips"> & { from: number }) {
  return (
    <>
      {!!steps?.length && (
        <ol className="mx-5 mt-4">
          {steps.map((s, i) => (
            <li key={i} className="guide-line relative grid grid-cols-[26px_1fr] gap-3 pb-3.5 last:pb-0" style={line(from + i)}>
              {i < steps.length - 1 && <span aria-hidden className="absolute left-3 top-7 bottom-0.5 w-0.5 bg-[#E6E8F6]" />}
              <span
                aria-hidden
                className={`grid place-items-center w-[26px] h-[26px] rounded-full border text-[12px] font-bold ${
                  s.mark === "stop" ? "bg-[#16A34A] border-[#16A34A] text-white" : s.mark === "default" ? "bg-[#111827] border-[#111827] text-white" : "bg-[#F1F2FF] border-[#C7CCF5] text-[#4338CA]"
                }`}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <Said text={s.lead} className="pt-[3px] text-[14px] font-semibold leading-[1.4] text-[#111827]" />
                {s.text && <Said text={s.text} className="mt-0.5 text-[14px] leading-[1.5] text-[#4B5563]" />}
                {!!s.fork?.length && (
                  <div className={`mt-2 grid gap-2 ${s.fork.length > 1 ? "grid-cols-2" : ""}`}>
                    {s.fork.map((f, j) => (
                      <div key={j} className={`rounded-lg border px-2.5 py-2 text-[14px] leading-[1.5] ${j ? "bg-[#F8F9FB] text-[#374151] border-[#E3E5EA]" : "bg-[#EFFBF3] text-[#166534] border-[#C8ECD5]"}`}>
                        <b className="block mb-0.5 text-[10.5px] font-bold tracking-[0.08em] uppercase">{f.when}</b>
                        <Said text={f.then} as="div" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {!!tips?.length && (
        <div className="mx-5 mt-4 grid gap-2">
          {tips.map((t, i) => (
            <div key={i} className={`guide-line grid grid-cols-[16px_1fr] gap-2.5 rounded-[10px] border px-3 py-2.5 text-[14px] leading-[1.5] ${TIP[t.kind].box}`} style={line(from + (steps?.length ?? 0) + i)}>
              <Icon name={TIP[t.kind].icon} size={16} strokeWidth={2.2} className={`mt-px ${TIP[t.kind].color}`} />
              {sentences(t.text).length < 2 ? <p><b className="font-semibold">{TIP[t.kind].label}</b> <Marked text={t.text} /></p> : (
                <div><b className="font-semibold">{TIP[t.kind].label}</b><Said text={t.text} className="mt-0.5" /></div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* -- Motion ------------------------------------------------------------------------------------------------------------
 * One guide that moves, not a set of popups (owner, 28 Dec 2026). The light, the card, the pointer and the page's own
 * scroll run on one clock (`Flight`), so they set off and land together. Everything that is measured is measured where it
 * will end up: the card's outer box takes its final place at once and only the wrapper inside it is moved, by an offset
 * that runs down to nothing. A second press starts a new flight from wherever the first one had got to, so nothing queues.
 */
const OPEN_MS = 360, MOVE_MS = 280, CLOSE_MS = 240;
const GLIDE = "cubic-bezier(0.32, 0.72, 0, 1)", SETTLE = "cubic-bezier(0.23, 1, 0.32, 1)";
const glide = cubicBezier(0.32, 0.72, 0, 1); // the same curve as GLIDE, for the parts driven frame by frame
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = () => window.innerWidth <= PHONE_W;

/** What the light falls on: the target, and the step's second lit thing (`alsoShow`) where it has one. */
type Lit = { box: Box | null; also: Box | null };
type Pane = { n: Element; x0: number; y0: number; x1: number; y1: number };
/** Offsets still to run off, from `t0` over `ms`; `t0` is set by the first frame drawn (0 until then), so a slow render
 *  costs the flight a late start and never its first half. `lit`: where the light set off from (null: it is not moving, and is
 *  drawn on its target, so a scroll never leaves it behind). `panes`: scrollers on their way to showing the target. */
const reached = (f: Flight | null) => (!f ? 1 : !f.t0 ? 0 : glide(Math.min(1, (performance.now() - f.t0) / f.ms)));
type Flight = { t0: number; ms: number; lit: Lit | null; card: { x: number; y: number; h: number }; tap: { x: number; y: number }; panes: Pane[] };
/** One of the parts moved frame by frame, by its `data-part` name. */
const partOf = (root: HTMLElement | null, name: "light" | "travel" | "turn" | "sheet" | "body" | "foot" | "pointer") => root?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;

const middle = (b: Box): Box => ({ top: b.top + b.height / 2, left: b.left + b.width / 2, width: 0, height: 0 });
/** The lit box part of the way (`e`, 0 to 1) from one place to the next. With nothing at one end, it opens from the
 *  other's middle or closes into it. */
export function between(a: Box | null, b: Box | null, e: number): Box | null {
  if (e >= 1 || (!a && !b)) return b;
  const f = a ?? middle(b!), t = b ?? middle(a!);
  const m = (k: keyof Box) => f[k] + (t[k] - f[k]) * e;
  return { top: m("top"), left: m("left"), width: m("width"), height: m("height") };
}

/** A rounded box as an SVG path, `grow` px larger all round. */
const roundBox = (b: Box | null, grow: number, radius: number) => {
  if (!b) return "";
  const w = Math.max(0, b.width + 2 * grow), h = Math.max(0, b.height + 2 * grow), r = Math.min(radius + grow, w / 2, h / 2), x = b.left - grow, y = b.top - grow;
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
};
/** The dim with its holes, then the rings round them. Written straight to the SVG: a frame of it renders nothing in React. */
function drawLight(svg: Element | null, { box, also }: Lit) {
  const d = ["M0 0H20000V20000H0Z" + roundBox(box, 0, 12) + roundBox(also, 0, 8), roundBox(box, 5, 12), roundBox(box, 1.5, 12), roundBox(also, 3.5, 8), roundBox(also, 1, 8)];
  svg?.querySelectorAll("path").forEach((p, i) => p.setAttribute("d", d[i]));
}

/** Every box that can scroll around these elements, the ones that only scroll by script included. */
function panesOf(...els: (HTMLElement | null)[]): Element[] {
  const out = new Set<Element>();
  for (const el of els) for (let n = el?.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth) out.add(n);
  return [...out];
}

/** The centre of an element in the page's zoomed pixels; null when none of it shows. */
function centreOf(el: Element | null | undefined): { x: number; y: number } | null {
  const r = el instanceof HTMLElement && el.isConnected ? shownPart(el) : null, z = appZoom();
  return r && { x: (r.left + r.width / 2) / z, y: (r.top + r.height / 2) / z };
}

/** Where a guide's step lives: its open row, or the window it is worked in. */
const FORM = '[id^="act-"], [role="dialog"], fieldset';
/** The first thing left to fill in the step's form. A question answered by choosing is given whole, never one option. */
function firstField(from: Element | null | undefined): HTMLElement | null {
  const form = from?.closest(FORM);
  if (!form) return null;
  for (const f of form.querySelectorAll<HTMLInputElement>("input, textarea, select")) {
    if (f.disabled || f.readOnly || f.tabIndex < 0 || /^(hidden|search|checkbox|button|submit|file)$/.test(f.type) || /search|filter/i.test(`${f.placeholder} ${f.getAttribute("aria-label")}`)) continue;
    if (f.type === "radio") {
      if (form.querySelector(`input[type="radio"][name="${CSS.escape(f.name)}"]:checked`)) continue;
      const group = f.closest<HTMLElement>('[data-guide="decision"], [role="radiogroup"], fieldset');
      if (group && group !== form) return group;
      continue;
    }
    if (!f.value.trim() && f.getClientRects().length) return f;
  }
  return null;
}

/**
 * The guide leaving. React has already taken it off the page; its own nodes are put back for a quarter of a second,
 * inert and unnamed (nothing looking for an open guide finds them), so the card can go back into the button it came from.
 * With a `field`, the last card hands over instead: the light moves to the first field left to fill, and rests there a
 * moment after the dim has gone.
 */
function leave(root: HTMLElement, o: { card: Box; at: { x: number; y: number }; lit: Lit; to: Element | null; field: HTMLElement | null }) {
  root.inert = true;
  root.setAttribute("aria-hidden", "true");
  for (const n of [root, ...root.querySelectorAll("*")]) for (const a of ["data-guide-tour", "data-guide-pointer", "data-guide-wrong", "role", "aria-modal", "aria-label"]) n.removeAttribute(a);
  root.dataset.guideLeaving = "";
  document.body.append(root);
  root.querySelector(".guide-tap")?.remove();
  root.querySelector(".guide-breathe")?.remove();
  const still = calm(), gone = () => root.remove();
  const fade = (n: Element | null | undefined, ms: number, delay = 0) => n?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, delay, easing: "ease-out", fill: "both" });
  if (o.field && !still && !shownPart(o.field)) o.field.scrollIntoView({ block: "center", behavior: "instant" });
  if (still) { fade(root, 140)!.onfinish = gone; return; }

  const svg = partOf(root, "light");
  const paths = [...(svg?.querySelectorAll("path") ?? [])];
  fade(paths[0], 220);
  const c = centreOf(o.field ?? o.to);
  const dx = c ? c.x - (o.card.left + o.card.width / 2) : o.at.x, dy = c ? c.y - (o.card.top + o.card.height / 2) : o.at.y + 18;
  partOf(root, "travel")?.animate([{ transform: `translate3d(${o.at.x}px, ${o.at.y}px, 0)` }, { transform: `translate3d(${dx}px, ${dy}px, 0)` }], { duration: CLOSE_MS, easing: GLIDE, fill: "forwards" });
  const lean = Math.sign(dx) * (small() ? 6 : 18);
  partOf(root, "turn")?.animate(
    [{ opacity: 1, transform: "rotateX(0deg) rotateY(0deg) scale(1)" }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: c ? `rotateX(${small() ? -12 : -26}deg) rotateY(${lean}deg) scale(0.3)` : "rotateX(-14deg) rotateY(0deg) scale(0.95)" }],
    { duration: CLOSE_MS, easing: GLIDE, fill: "forwards" },
  );
  if (!o.field) { for (const p of paths.slice(1)) fade(p, 140); setTimeout(gone, CLOSE_MS); return; }
  for (const p of paths.slice(1)) fade(p, 260, 800);
  setTimeout(gone, 1100);
  // Read each frame, so the ring stays on the field if the page moves under it.
  const t0 = performance.now(), z = appZoom(), field = o.field;
  const frame = () => {
    if (!root.isConnected) return;
    const r = shownPart(field);
    const b = r && { top: r.top / z - PAD, left: r.left / z - PAD, width: r.width / z + 2 * PAD, height: r.height / z + 2 * PAD };
    drawLight(svg, { box: between(o.lit.box, b, glide(Math.min(1, (performance.now() - t0) / MOVE_MS))), also: null });
    requestAnimationFrame(frame);
  };
  frame();
}

/** An answer the desk marked wrong: the guide goes on, but its tile must not turn to a tick for it. */
const WRONG = '[data-guide="decision-result"][data-correct="false"], [data-guide="message-result"][data-correct="false"], [data-guide="rmf-result"] p + p';

/** The header's icon: a small slab that turns over to show the next card's icon, or a tick for a right answer. */
function Tile({ turns, faces, small: s }: { turns: number; faces: [IconName, IconName]; small: boolean }) {
  return (
    <span aria-hidden data-guide-tile className={`guide-tile shrink-0 ${s ? "h-[30px] w-[30px]" : "h-[38px] w-[38px]"}`}>
      <span className="guide-tile-turn" style={{ transform: `translateZ(-4px) rotateY(${turns * 180}deg)` }}>
        {[-2, 0, 2].map((z) => <span key={z} className="absolute inset-0 rounded-[10px] bg-[#312E81]" style={{ transform: `translateZ(${z}px)` }} />)}
        {faces.map((f, i) => (
          <span key={i} className={`guide-tile-face grid place-items-center rounded-[10px] text-white ${f === TICK ? "bg-[#16A34A]" : "bg-[#4338CA]"}`} style={{ transform: `rotateY(${i * 180}deg) translateZ(4px)` }}>
            <Icon name={f === TICK ? "check" : f} size={s ? 15 : 18} strokeWidth={f === TICK ? 3 : undefined} />
          </span>
        ))}
      </span>
    </span>
  );
}
const TICK = "tick" as IconName; // the tile's own name for a right answer, so a card whose icon is a check stays indigo

/** A spotlight coach-mark tour: dims the page, cuts a hole around the current target, and shows a
 *  smartly-placed "Step X of N" tooltip with an arrow + Back / Next / Skip. Purely presentational:
 *  the parent owns `step` (-1 = closed) and persistence.
 *
 *  Motion model (owner, 28 Dec 2026; it replaces "the hole never tweens and the card only cross-fades"): one guide that
 *  travels. On a card change the light glides and reshapes to the new target, the card goes with it and turns a few
 *  degrees (Next one way, Back the other), the pointer moves on and taps once, and a target off screen is scrolled to in
 *  the same 280ms. It opens out of the button that started it and goes back into it. Between card changes nothing
 *  tweens: on a scroll or a resize the light is redrawn on its target in the same frame. See "Motion" above.
 *  With prefers-reduced-motion everything takes its place at once, with short fades. */
export function GuidedTour({ steps, step, onStep, onClose, onAway, required }: {
  steps: TourStep[];
  step: number;
  onStep: (i: number) => void;
  onClose: () => void;
  /** A walkthrough that runs once and has no button to replay it: no Skip, no close, Esc ignored. */
  required?: boolean;
  /** A step with `away` was done: the window it opened, to resume the tour when that window closes. */
  onAway?: (away: string | (() => boolean)) => void;
}) {
  const [box, setBox] = useState<Box>(OFFSCREEN);
  const [pos, setPos] = useState<Pos | null>(null);
  // The card dragged aside by its header (owner, 23 Nov 2026: on a short screen a tall card has no clear place, so the
  // learner can move it off what they need). Kept per card: the next card is placed afresh.
  const [nudge, setNudge] = useState({ step: -1, x: 0, y: 0 });
  const off = nudge.step === step ? nudge : { step, x: 0, y: 0 };
  const dragCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const z = appZoom(), sx = e.clientX, sy = e.clientY, bx = off.x, by = off.y, el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => {
      const card = tipRef.current, base = pos;
      if (!card || !base) return;
      // Held inside the screen: the header must stay reachable to drag it back.
      const maxX = window.innerWidth / z - card.offsetWidth - MARGIN, maxY = window.innerHeight / z - 60;
      const x = Math.min(maxX - base.left, Math.max(MARGIN - base.left, bx + (m.clientX - sx) / z));
      const y = Math.min(maxY - base.top, Math.max(MARGIN - base.top, by + (m.clientY - sy) / z));
      setNudge({ step, x, y });
    };
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  };
  // A phone card's form (phonePlace), and the card the learner opened back up from it ("More"): kept per card.
  const [fitAt, setFitAt] = useState<{ step: number; fit: Fit }>({ step: -1, fit: "full" });
  const fit = fitAt.step === step ? fitAt.fit : "full";
  const [more, setMore] = useState(-1);
  const fitRef = useRef<Fit>("full");
  const moreRef = useRef(-1);
  useLayoutEffect(() => { moreRef.current = more; });
  // Its two heights, each measured while it is drawn that way; and the card whose target was scrolled above the dock.
  const heights = useRef<{ full: number | null; compact: number }>({ full: null, compact: 104 });
  const docked = useRef(-1);
  const [shown, setShown] = useState(false);
  // The cursor steps aside while the mentee is typing in the lit field it points at.
  const [typing, setTyping] = useState(false);
  const tipRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The flight everything is on (null: all at rest).
  const flight = useRef<Flight | null>(null);
  const flightRaf = useRef(0);
  // Where the light belongs, and where it was last drawn; the card's last place; the pointer's.
  const goal = useRef<Lit>({ box: null, also: null });
  const drawn = useRef<Lit>({ box: null, also: null });
  const laid = useRef<{ left: number; top: number; h: number } | null>(null);
  const tapped = useRef<{ left: number; top: number } | null>(null);
  // Until when a change of place is glided to rather than taken at once: a new card, or a card that changes sides.
  const gliding = useRef(0);
  // What was clicked last (the button that starts a guide), what the guide came from, and how it is ending.
  const pressed = useRef<{ el: Element; at: number; rect: DOMRect } | null>(null);
  const source = useRef<{ el: Element; x: number; y: number } | null>(null);
  const ending = useRef<"home" | "form" | "target">("home");
  const lastLit = useRef<HTMLElement | null>(null);
  const stepRef = useRef<TourStep | null>(null);
  /** Mirror of what's committed, so a tracking frame that measures no change costs nothing. Null
   *  forces the next measurement through (step change / reopen). */
  const lastRef = useRef<{ box: Box | null; pos: Pos | null; also?: string; tap?: string; point?: HTMLElement | null; over?: boolean; hop?: number }>({ box: null, pos: null });
  // Undo for windows moved aside when the cell pointed at changed mid-card (reposition); run as the card ends.
  const recover = useRef<() => void>(() => {});
  // Where the do-it cursor's tip is, measured with the hole (tapAt).
  // `hop` counts the cells it has moved on to within a card, so it taps each one once.
  const [tap, setTap] = useState<{ left: number; top: number; hop: number } | null>(null);
  // The target is inside a modal that stacks above the tour (the undertaking's letter, z 75): the tour goes over it, or
  // its card sits under the modal's backdrop, dimmed and unclickable (F1.1 step 3, "Last, sign the undertaking").
  const [over, setOver] = useState(false);
  const [seen, setSeen] = useState<number[]>([]);

  // Through a ref: a parent that passes fresh arrows on every render (the desk modal re-renders on
  // each keystroke) must not restart the step, which re-hid and re-showed the card per letter.
  const cb = useRef({ onStep, onClose, onAway });
  useLayoutEffect(() => { cb.current = { onStep, onClose, onAway }; });
  // A nextWhen step: whether Next is unlocked yet, polled while the step runs.
  const [ready, setReady] = useState(false);
  const [wrong, setWrong] = useState<string[]>([]);
  // The card whose practice answer is in and right: its tile shows a tick.
  const [rightAt, setRightAt] = useState(-1);
  const sealed = useRef({ step: -1, was: false });

  // Wanting to run is not running: another tour on screen goes first (useTourTurn).
  const wants = step >= 0 && step < steps.length;
  const active = useTourTurn(wants) && wants;
  // Before every other effect below, which all read it (declared first, so it runs first).
  const stepNo = useRef(-1);
  useLayoutEffect(() => { stepRef.current = active ? steps[step] : null; stepNo.current = step; });
  // The way the learner is moving: a card passed over (`skip`) on the way back passes over backwards, or Back
  // onto it would bounce straight forward again.
  const prevStep = useRef(-1);

  /** Everything drawn as it stands at this moment of the flight. */
  const draw = useCallback(() => {
    const f = flight.current, root = rootRef.current;
    const e = reached(f), k = 1 - e;
    drawn.current = f?.lit ? { box: between(f.lit.box, goal.current.box, e), also: between(f.lit.also, goal.current.also, e) } : { ...goal.current };
    drawLight(partOf(root, "light"), drawn.current);
    const put = (name: Parameters<typeof partOf>[1], css: "transform" | "clipPath", v: string) => { const n = partOf(root, name); if (n) n.style[css] = v; };
    const shift = (x: number, y: number) => (k && (x || y) ? `translate3d(${x * k}px, ${y * k}px, 0)` : "");
    const c = f?.card ?? { x: 0, y: 0, h: 0 }, h = laid.current?.h ?? 1, d = c.h * k;
    put("travel", "transform", shift(c.x, c.y));
    // The white sheet stretches from the last card's height to this one's, its foot riding on the edge; the text never scales.
    put("sheet", "transform", d ? `scaleY(${(h + d) / h})` : "");
    put("foot", "transform", d ? `translateY(${d}px)` : "");
    put("body", "clipPath", d < 0 ? `inset(0 0 ${-d}px 0)` : "");
    put("pointer", "transform", shift(f?.tap.x ?? 0, f?.tap.y ?? 0));
  }, []);

  /** Set off (again) from wherever everything is now. What is passed is added to what is still to run off. */
  const settled = useRef<() => void>(() => {});
  const fly = useCallback((ms: number, d: { light?: Lit; card?: Flight["card"]; tap?: Flight["tap"]; panes?: Pane[] }) => {
    const f = flight.current, k = 1 - reached(f);
    const add = <T extends Record<string, number>>(was: T | undefined, more: T | undefined, zero: T) => Object.fromEntries(Object.keys(zero).map((i) => [i, (was?.[i] ?? 0) * k + (more?.[i] ?? 0)])) as T;
    flight.current = {
      t0: 0,
      ms: f && !f.t0 ? Math.max(ms, f.ms) : ms,
      lit: d.light ?? (f?.lit ? drawn.current : null),
      card: add(f?.card, d.card, { x: 0, y: 0, h: 0 }),
      tap: add(f?.tap, d.tap, { x: 0, y: 0 }),
      panes: d.panes ?? (f?.panes ?? []).map((p) => ({ ...p, x0: p.n.scrollLeft, y0: p.n.scrollTop })),
    };
    const land = () => {
      const g = flight.current;
      if (!g) return;
      g.t0 ||= performance.now();
      const p = calm() ? 1 : Math.min(1, (performance.now() - g.t0) / g.ms), e = glide(p);
      for (const s of g.panes) s.n.scrollTo({ left: s.x0 + (s.x1 - s.x0) * e, top: s.y0 + (s.y1 - s.y0) * e, behavior: "instant" });
      if (p >= 1) flight.current = null;
      draw();
      if (p < 1) flightRaf.current = requestAnimationFrame(land);
      else if (g.panes.length) settled.current();
    };
    cancelAnimationFrame(flightRaf.current);
    if (calm()) land(); else { draw(); flightRaf.current = requestAnimationFrame(land); }
  }, [draw]);

  /** The card's turn as it changes: away from the way the learner is going and back, `dir` 1 for Next and -1 for Back.
   *  From whatever angle an unfinished turn had reached. */
  const turnCard = useCallback((dir: number) => {
    const el = partOf(rootRef.current, "turn");
    if (!el) return;
    if (calm()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" }); return; }
    const from = getComputedStyle(el).transform;
    el.getAnimations().forEach((a) => a.cancel());
    const deg = small() ? 5 : 11;
    el.animate(
      [
        { transform: from === "none" ? "rotateY(0deg)" : from, easing: "ease-out" },
        { transform: dir ? `translateZ(-30px) rotateY(${-dir * deg}deg)` : "translateZ(-26px) rotateX(3deg)", offset: 0.3, easing: SETTLE },
        { transform: "translateZ(0px) rotateY(0deg)" },
      ],
      { duration: dir ? MOVE_MS : 240 },
    );
  }, []);

  // Measure and commit only on actual movement. The tracking loop runs at frame rate, so setting
  // state unconditionally would re-render 60 times a second for nothing. While the page is on its way to the target
  // everything is measured with it already there (`force`), or not at all.
  const reposition = useCallback((force?: boolean) => {
    const s = stepRef.current;
    if (!s) return;
    const panes = flight.current?.panes ?? [];
    if (panes.length && force !== true) return;
    const now = panes.map((p) => [p.n.scrollLeft, p.n.scrollTop]);
    for (const p of panes) p.n.scrollTo({ left: p.x1, top: p.y1, behavior: "instant" });
    const last = lastRef.current;
    const wasBox = last.box, arriving = performance.now() < gliding.current;
    // A new cell pointed at (the step's first, or the next one to fill as the learner works down a row) is brought
    // into view sideways once; scrolled away by the learner afterwards, it is not fought over.
    const pt = s.pointAt?.() ?? null;
    if (pt !== last.point) {
      const first = last.point === undefined;
      last.point = pt;
      revealX(pt);
      revealY(pt, s.getEl(), !arriving);
      if (!first) { last.hop = (last.hop ?? 0) + 1; gliding.current = performance.now() + 120; }
      // The next cell along the row may sit under a window the first one was clear of: moved aside like the first.
      if (!first) { const prev = recover.current; const next = clearCovering(s); recover.current = () => { next(); prev(); }; }
    }
    const raw = clearOfWindow(visibleRect(s.getEl()), s.alsoShow?.()?.getBoundingClientRect() ?? null);
    // A rect is measured in viewport pixels, the hole and the card are drawn in the page's zoomed
    // ones. Convert here, once, so everything downstream is already in the units it is written in.
    const z = appZoom();
    const r = raw ? { top: raw.top / z, left: raw.left / z, width: raw.width / z, height: raw.height / z } : null;

    const b = r ? { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 } : OFFSCREEN;
    if (!last.box || last.box.top !== b.top || last.box.left !== b.left || last.box.width !== b.width || last.box.height !== b.height) {
      last.box = b;
      setBox(b);
    }
    goal.current.box = r ? b : null;
    const t = tapAt(s, b, z);
    const tKey = t ? `${t.left},${t.top},${last.hop ?? 0}` : "";
    if (last.tap !== tKey) {
      last.tap = tKey;
      setTap(t && { ...t, hop: last.hop ?? 0 });
    }
    // The step's second window, when it is raised over the dim (it sits clear of the target): the
    // card keeps off it.
    const modal = s.getEl()?.closest<HTMLElement>('[role="dialog"][aria-modal="true"]');
    const above = !!modal && Number(getComputedStyle(modal).zIndex) >= 70;
    if (last.over !== above) {
      last.over = above;
      setOver(above);
    }
    const alsoEl = s.alsoShow?.() ?? null;
    const sameLayer = !!alsoEl && !!raw && topLayer(alsoEl) === topLayer(s.getEl());
    const av = sameLayer ? visibleRect(alsoEl) : null;
    const ab = av ? { top: av.top / z - 4, left: av.left / z - 4, width: av.width / z + 8, height: av.height / z + 8 } : null;
    const abKey = ab ? `${ab.top},${ab.left},${ab.width},${ab.height}` : "";
    goal.current.also = ab;
    last.also = abKey;
    const ar = alsoEl?.getBoundingClientRect();
    const tr = raw;
    const clearOf = !!(ar && tr) && (ar.right <= tr.left || ar.left >= tr.left + tr.width || ar.bottom <= tr.top || ar.top >= tr.top + tr.height);
    const inPage = (b: { top: number; left: number; width: number; height: number } | null | undefined): Box | null =>
      b ? { top: b.top / z, left: b.left / z, width: b.width / z, height: b.height / z } : null;
    const raised = clearOf ? inPage(ar) : null;
    // The part of each that shows: a cell scrolled half under its pane's edge keeps the card off what is on screen.
    const focusEl = s.pointAt?.() ?? null;
    const focus = inPage(focusEl?.getBoundingClientRect());
    const th = tipRef.current?.offsetHeight ?? 170;
    // With them, the "lock?" strip a check opens (confirm-lock.tsx): the card tells the learner to click its Yes, and sat on
    // it (walk, 1 Dec 2026: F1.1 step 5, the click on "Yes, lock my answers" landed on the card).
    const over = [...document.querySelectorAll<HTMLElement>(`${OVER_TOUR}, [data-guide="confirm-lock"]`)].map((n) => inPage(n.getBoundingClientRect())).filter((b): b is Box => !!b && b.width > 0);
    let p: Pos;
    if (r && window.innerWidth <= PHONE_W) {
      const vw = window.innerWidth / z, vh = window.innerHeight / z;
      const left = Math.max(MARGIN, Math.min((vw - TIP_W) / 2, vw - TIP_W - MARGIN));
      const hs = heights.current;
      // Read off the card as drawn, not as last decided: a decision not yet rendered would be measured at the wrong height.
      const drawn = tipRef.current?.dataset.form;
      if (drawn === "full") hs.full = th; else if (drawn === "short") hs.compact = th;
      if (moreRef.current === stepNo.current) {
        // Opened back up by the learner: whole, at the screen's edge away from the target, its middle scrolling.
        p = { side: "float", top: r.top + r.height / 2 > vh / 2 ? MARGIN : vh - th - MARGIN, left, arrow: 0 };
      } else {
        const res = phonePlace(focus && !s.clear ? [r, focus] : [r], vw, vh, hs.full ?? th, hs.compact, raised, over);
        p = res.pos;
        if (res.fit !== fitRef.current) { fitRef.current = res.fit; setFitAt({ step: stepNo.current, fit: res.fit }); }
        // Docked: the target scrolled up above the card, once per card, so a learner's own scrolling is not fought.
        const n = focusEl ?? s.getEl();
        if (res.fit === "dock" && docked.current !== stepNo.current && n) {
          docked.current = stepNo.current;
          const room = (vh - hs.compact - MARGIN - GAP) * z;
          const b = n.getBoundingClientRect();
          const tall = b.height > room - 64 * z;
          if (tall ? b.top > room / 2 : b.bottom > room) {
            const prev = n.style.scrollMarginBottom;
            n.style.scrollMarginBottom = `${window.innerHeight - room}px`;
            n.scrollIntoView({ block: tall ? "start" : "end", behavior: arriving || calm() ? "instant" : "smooth" });
            n.style.scrollMarginBottom = prev;
          }
        }
      }
    } else {
      // The step panel's controls the learner may use next, and the toolbar menu if one is open: none inside the target.
      const tEl = s.getEl();
      const soft = [...document.querySelectorAll<HTMLElement>('aside[aria-label^="Your work"] :is(button, input, select, textarea):not([disabled]), [data-guide-menu]')]
        // Not "Show me how": it replays the guide already on screen, so a card on it hides nothing the learner needs.
        .filter((n) => !tEl?.contains(n) && !n.contains(tEl) && !n.closest("[data-guide-tour]") && n.dataset.guide !== "show-me-how")
        .map((n) => inPage(shownPart(n)))
        .filter((b): b is Box => !!b);
      // What the learner reads while filling the cell pointed at: its row, its table's column headings and the worked
      // example row (owner, 1 Dec 2026: T7.2 step 7, the card sat on the grey worked row and on the F and G headings).
      for (const n of readWith(focusEl)) { const b = inPage(shownPart(n)); if (b) soft.push(b); }
      // A target inside a floating window (a clause in the Quick Reference, a row of a reference page): the rest of that
      // window is read with it, the entries above and below (T4.1 step 2, card 4: the card sat on the next clause).
      const holder = tEl?.closest<HTMLElement>(FLOAT_WIN);
      const hb = holder && holder !== tEl ? inPage(shownPart(holder)) : null;
      if (hb) soft.push(hb);
      p = place(r, th, z, { raised, also: inPage(alsoEl && shownPart(alsoEl)), focus, soft, over, holder: hb });
    }
    if (!last.pos || last.pos.side !== p.side || last.pos.top !== p.top || last.pos.left !== p.left || last.pos.arrow !== p.arrow) {
      // A card that jumps to another side while its target hardly moved is walked there; one that follows its target is not.
      if (last.pos && wasBox && Math.hypot(p.left - last.pos.left, p.top - last.pos.top) > Math.hypot(b.left - wasBox.left, b.top - wasBox.top) + 24) gliding.current = performance.now() + 120;
      last.pos = p;
      setPos(p);
    }
    panes.forEach((g, i) => { g.x1 = g.n.scrollLeft; g.y1 = g.n.scrollTop; g.n.scrollTo({ left: now[i][0], top: now[i][1], behavior: "instant" }); });
    draw();
  }, [draw]);
  useLayoutEffect(() => { settled.current = reposition; });

  // Step change: find where the target will be once it is scrolled to, send the light, the card and the scroll there
  // together, then track it for a beat (catches a brief expand, or a HUD reveal).
  useLayoutEffect(() => {
    if (!active) return;
    const s = stepRef.current!;
    lastRef.current = { box: null, pos: null };
    // Each card measured and placed afresh, whole first.
    fitRef.current = "full";
    heights.current.full = null; docked.current = -1;
    const backwards = step < prevStep.current;
    prevStep.current = step;
    if (s.skip?.()) {
      const to = backwards && step > 0 ? step - 1 : step + 1;
      // At once, before anything is painted: the card stays up between steps, and one passed over must not flash by.
      if (to < steps.length) cb.current.onStep(to); else cb.current.onClose();
      return;
    }
    s.onEnter?.();
    const first = !laid.current;
    if (first) {
      // The button that started it: the one just pressed, or, where the guide starts by itself, the step's own button.
      const p = pressed.current;
      const own = () => { const form = s.getEl()?.closest(FORM); return [...document.querySelectorAll('[data-guide="show-me-how"]')].find((n) => form?.contains(n)); };
      const el = p && performance.now() - p.at < 700 ? p.el : own();
      const c = el === p?.el && p ? { x: (p.rect.left + p.rect.width / 2) / appZoom(), y: (p.rect.top + p.rect.height / 2) / appZoom() } : centreOf(el);
      source.current = el && c ? { el, ...c } : null;
      ending.current = "home";
      drawn.current = { box: c && middle({ top: c.y, left: c.x, width: 0, height: 0 }), also: null };
      flight.current = null;
    } else turnCard(backwards ? -1 : 1);
    const ms = first ? OPEN_MS : MOVE_MS;
    gliding.current = performance.now() + 120;

    // Scroll is locked for every step of the tour. The mentee is reading a card about one specific
    // thing, and scrolling it off screen leaves them reading instructions for something they can no
    // longer see — on a step pointing at a field they are meant to type in, that is the step lost.
    // Taken here, before the scroll below: freezing a container mid-animation is asking for a
    // half-finished scroll, whereas a container frozen first still scrolls programmatically.
    // Re-taken each step because the walk crosses panes, and released by the cleanup — which also
    // runs on unmount, so navigating away mid-tour cannot leave the page frozen.
    // Both key off the target, so both are re-taken below if it only turns up later.
    let thaw = freezeScroll(s.getEl());
    let drop = liftTarget(s.getEl());
    // Only when it sits clear of the target. On a phone the window covers the field; clearCovering
    // below sends it behind for the step instead, since the field has to be reachable (the step
    // before has just shown them the value). It comes back on top when the step ends.
    const also = s.alsoShow?.();
    const tr = s.getEl()?.getBoundingClientRect();
    const ar = also?.getBoundingClientRect();
    const clear = !!(tr && ar) && (ar.right <= tr.left || ar.left >= tr.right || ar.bottom <= tr.top || ar.top >= tr.bottom);
    const lower = clear ? raiseOver(also) : () => {};
    // Taken as the target is scrolled to (`arrive`), so the centre point is the real one.
    let unsink = () => {};
    // Again once a smooth scroll has settled: before it, the target may not be where it will end up
    // (or on screen at all), and the window over its final place would be missed.
    const resinkId = setTimeout(() => { const prev = unsink; const next = clearCovering(s); unsink = () => { next(); prev(); }; }, 700);

    // Off screen, or on screen but partly hidden by its own pane (the last folder under the fold of
    // the My Tasks window): either way it is scrolled to, so the step points at all of it.
    const hidden = (n: HTMLElement) => {
      const b = n.getBoundingClientRect();
      // A row wholly below its pane's edge (SITL-ERM-001 under the fold of the Policy Library, T7.1 step 8) is
      // in the viewport by its box, but none of it shows: the hole lit whatever sat there instead.
      const part = shownPart(n);
      // Sideways too: a cell of a register wider than its window, part under the pane's edge.
      return !inView(b) || !part || part.height < b.height - 2 || part.width < Math.min(b.width, window.innerWidth) - 2;
    };
    const scrollTo = (n: HTMLElement) => {
      // Sideways first, each in its own pane (revealX): the target, then the cell pointed at, which wins where they
      // share a pane. Then up or down; with both in view across, that scroll moves nothing sideways.
      revealX(n);
      revealX(stepRef.current?.pointAt?.() ?? null);
      const b = n.getBoundingClientRect();
      if (!hidden(n)) { revealY(stepRef.current?.pointAt?.() ?? null, n, false); return; }
      const tall = b.height > window.innerHeight * 0.7;
      n.scrollIntoView({ behavior: "instant", block: tall ? "start" : inView(b) ? "nearest" : "center" });
      revealY(stepRef.current?.pointAt?.() ?? null, n, false);
    };

    let raf = 0;
    let poll = 0;
    let showId: ReturnType<typeof setTimeout> | undefined;

    // Track the target at frame rate for a beat, to catch the smooth-scroll, an expanding panel or
    // a late layout shift. Cheap now that reposition() only commits on real movement.
    const track = (ms: number) => {
      const stop = performance.now() + ms;
      const frame = () => {
        reposition();
        if (performance.now() < stop) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    // The target is there: jump to where it will end up, measure everything in that place, then put the scroll back and
    // let the flight carry it, so the page, the light and the card arrive together.
    const arrive = (n: HTMLElement) => {
      const from = drawn.current;
      lastLit.current = n;
      const panes = panesOf(n, s.pointAt?.() ?? null).map((p) => ({ n: p, x0: p.scrollLeft, y0: p.scrollTop, x1: 0, y1: 0 }));
      flight.current?.panes.splice(0);
      gliding.current = performance.now() + 120;
      scrollTo(n);
      const prev = unsink, next = clearCovering(s);
      unsink = () => { next(); prev(); };
      reposition();
      for (const p of panes) { p.x1 = p.n.scrollLeft; p.y1 = p.n.scrollTop; }
      const moved = panes.filter((p) => p.x0 !== p.x1 || p.y0 !== p.y1);
      for (const p of moved) p.n.scrollTo({ left: p.x0, top: p.y0, behavior: "instant" });
      fly(ms, { light: from, panes: moved });
      setShown(true);
      track(650);
    };

    const el = s.getEl();
    if (el) arrive(el);
    else {
      // A step whose onEnter navigates elsewhere has no target until that page mounts and loads.
      // Wait for it on a timer — polling a missing element at 60fps is pure burn.
      // Light and card hold their place for a moment, since a target one render away (a menu's item) is there by then and
      // they go straight to it. Then the light closes, and the card takes the middle of the screen and is read there.
      const shut = () => { goal.current = { box: null, also: null }; fly(ms, { light: drawn.current }); };
      const middleOfScreen = () => { shut(); gliding.current = performance.now() + 120; reposition(); };
      // An optional step is one whose section may simply not exist for this user; give it just long
      // enough to appear, then move on rather than parking on a blank.
      const giveUp = performance.now() + (s.optional ? 600 : 4000);
      if (s.optional) { shut(); setShown(false); } // it may never come: nothing of its card is shown until it does
      else showId = setTimeout(() => { const n = stepRef.current?.getEl(); if (n) late(n); else { middleOfScreen(); setShown(true); } }, first ? 0 : 40);
      const late = (n: HTMLElement) => {
        clearInterval(poll);
        thaw(); thaw = freezeScroll(n); // the real scroller was unknowable until now
        drop(); drop = liftTarget(n);
        arrive(n);
      };
      poll = window.setInterval(() => {
        const n = stepRef.current?.getEl();
        if (n) late(n);
        else if (performance.now() > giveUp) {
          clearInterval(poll);
          if (!s.optional) setShown(true); // never showed up — card floats over the dim
          else if (step + 1 < steps.length) cb.current.onStep(step + 1);
          else cb.current.onClose();
        }
      }, 120);
    }

    // Scrolled to and still not all on screen (a decision's feedback on a phone: the why of each option runs on below
    // the fold, under the desk's header and toolbar): frozen, its last option could not be read until the guide moved
    // on. Its scroller is let go; scrolling it keeps the lit thing in view, and the hole follows.
    // Again whenever it grows (the feedback appearing under a question answered on its own card).
    let settled = false;
    const fit = () => {
      const n = s.getEl();
      const part = n && shownPart(n);
      if (settled && n && (!part || part.height < n.getBoundingClientRect().height - 2)) { thaw(); thaw = () => {}; }
    };
    const fitId = setTimeout(() => { settled = true; fit(); }, 750);

    // A target that grows (a flag appearing under a field) keeps its hole and card in step.
    const ro = new ResizeObserver(() => { reposition(); fit(); });
    if (el) ro.observe(el);

    // A target that turns into another element after the card opened: a document still loading gives its window first
    // and the section the card is about a moment later, far down the window's pane. Nothing scrolled to it, so the hole
    // sat below the screen and the card pointed at nothing (walk, 1 Dec 2026: T7.2 step 2 "Section 6.3", T5.1 step 6
    // "Section 6.2"). Watched for the card's first seconds and treated as the target arriving late is.
    let cur = el;
    const until = performance.now() + 6000;
    const swap = window.setInterval(() => {
      if (performance.now() > until) return clearInterval(swap);
      const now = s.getEl();
      if (!cur || !now || now === cur) return;
      cur = now;
      thaw(); thaw = freezeScroll(now);
      drop(); drop = liftTarget(now);
      ro.observe(now);
      s.onEnter?.();
      arrive(now);
    }, 250);

    // A resize that reflows the page (a window narrowed past the stacked layout, a browser side panel opening) can
    // leave the target under the fold of a frozen scroller: nothing lit, no card, nothing to scroll. Brought back.
    const onResize = () => { const n = s.getEl(); if (n && hidden(n)) { scrollTo(n); reposition(); track(650); } };
    window.addEventListener("resize", onResize);

    return () => { clearInterval(swap); recover.current(); recover.current = () => {}; window.removeEventListener("resize", onResize); ro.disconnect(); thaw(); drop(); lower(); clearTimeout(resinkId); clearTimeout(fitId); unsink(); cancelAnimationFrame(raf); clearInterval(poll); clearTimeout(showId); };
  }, [step, active, reposition, steps.length, fly, turnCard]);

  // The card changed form (or the learner opened it up): placed again at its new height.
  useLayoutEffect(() => {
    if (!active) return;
    lastRef.current.pos = null;
    if (laid.current) gliding.current = performance.now() + 120;
    reposition(true);
  }, [fit, more, active, reposition]);

  // The card is in its new place (its outer box, which nothing moves): walk its inside there from where it was.
  useLayoutEffect(() => {
    const el = tipRef.current, turn = partOf(rootRef.current, "turn");
    if (!active || !el || !pos || !shown) return;
    const now = { left: pos.left + off.x, top: pos.top + off.y, h: el.offsetHeight }, was = laid.current;
    laid.current = now;
    if (!was) {
      // Out of its button, small and leaning, or up from just below where nothing on screen started it.
      const c = source.current, dx = c ? c.x - (now.left + TIP_W / 2) : 0, dy = c ? c.y - (now.top + now.h / 2) : 22;
      if (calm()) { fly(1, {}); turn?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" }); return; }
      fly(OPEN_MS, { card: { x: dx, y: dy, h: 0 } });
      const phone = small();
      turn?.animate(
        [{ opacity: 0, transform: c ? `rotateX(${phone ? -12 : -28}deg) rotateY(${Math.sign(dx) * (phone ? 8 : 20)}deg) scale(0.3)` : `rotateX(${phone ? -8 : -20}deg) rotateY(0deg) scale(0.94)` }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: "rotateX(0deg) rotateY(0deg) scale(1)" }],
        { duration: OPEN_MS, easing: GLIDE },
      );
    } else if (performance.now() < gliding.current && (was.left !== now.left || was.top !== now.top || was.h !== now.h)) {
      fly(MOVE_MS, { card: { x: was.left - now.left, y: was.top - now.top, h: was.h - now.h } });
    }
  }, [active, pos, off.x, off.y, shown, step, fit, more, fly]);

  // The pointer likewise: from the last thing it tapped to the next, or in from below right where it was not on screen.
  const asks = active && (!!steps[step]?.waitFor || (!!steps[step]?.nextWhen && !ready));
  const pointing = asks && !!tap && shown && !typing;
  useLayoutEffect(() => {
    const was = tapped.current;
    tapped.current = pointing ? tap : null;
    if (!pointing || !tap) return;
    if (!was) fly(MOVE_MS, { tap: { x: 46, y: 54 } });
    else if (performance.now() < gliding.current) fly(MOVE_MS, { tap: { x: was.left - tap.left, y: was.top - tap.top } });
  }, [pointing, tap, fly]);

  // What was clicked last: a guide that opens in the same breath came from it.
  useEffect(() => {
    const onPress = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("button, a, [role='button']");
      if (el && !el.closest("[data-guide-tour]")) pressed.current = { el, at: performance.now(), rect: el.getBoundingClientRect() };
    };
    document.addEventListener("click", onPress, true);
    return () => document.removeEventListener("click", onPress, true);
  }, []);

  // The one thing a card is waiting for, clicked: the card gives a nod and the ring flares, before the page has answered.
  useEffect(() => {
    if (!active || !steps[step]?.waitFor) return;
    const onHit = (e: MouseEvent) => {
      if (!stepRef.current?.getEl()?.contains(e.target as Node)) return;
      turnCard(0);
      partOf(rootRef.current, "light")?.querySelectorAll("path")[1]?.animate([{ strokeOpacity: 1 }, { strokeOpacity: 0.25 }], { duration: 320, easing: "ease-out" });
    };
    document.addEventListener("click", onHit, true);
    return () => document.removeEventListener("click", onHit, true);
  }, [active, step, steps, turnCard]);

  // Closing: see `leave`. The nodes are read now and put back once React has taken them off the page, before a paint.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return;
    const close = () => {
      const f = flight.current, l = laid.current, src = source.current;
      const k = 1 - reached(f);
      const at = { x: (f?.card.x ?? 0) * k, y: (f?.card.y ?? 0) * k }, lit = drawn.current, how = ending.current, target = lastLit.current;
      cancelAnimationFrame(flightRaf.current);
      queueMicrotask(() => {
        if (root.isConnected || !l) return; // still React's: a development double-run, not a close
        const field = how === "form" ? firstField(target ?? src?.el) : null;
        leave(root, { card: { left: l.left, top: l.top, width: TIP_W, height: l.h }, at, lit, to: how === "target" ? target : src?.el ?? null, field });
        // The keyboard goes on from there too. Not on a touch screen, where it would throw the on-screen keyboard up.
        const next = field?.matches("input, textarea, select") && matchMedia("(pointer: fine)").matches ? field : document.activeElement === document.body ? src?.el : null;
        if (next instanceof HTMLElement && next.isConnected) next.focus({ preventScroll: true });
      });
    };
    return close;
  }, [active]);

  // A "do it" step: watch for the action and move on when it has happened.
  useEffect(() => {
    if (!active) return;
    const wait = steps[step]?.waitFor;
    if (!wait) return;
    const away = steps[step]?.away;
    const id = window.setInterval(() => {
      if (!wait()) return;
      clearInterval(id);
      ending.current = "target";
      if (typeof away === "string") {
        cb.current.onClose();
        cb.current.onAway?.(away);
      } else if (step + 1 < steps.length) cb.current.onStep(step + 1);
      else cb.current.onClose();
    }, 150);
    return () => clearInterval(id);
  }, [active, step, steps]);

  useEffect(() => {
    const when = active ? steps[step]?.nextWhen : undefined;
    if (!when) return;
    // A field that cannot be typed in (read-only or disabled, e.g. after the work was submitted) can
    // never make `when` true: Next opens then, so the guide cannot get stuck on it.
    const locked = () => {
      const s = steps[step];
      const el = s?.pointAt?.() ?? s?.getEl();
      const f = el?.matches("input, textarea, select") ? el : el?.querySelector("input, textarea, select");
      return !!f && ((f as HTMLInputElement).readOnly || (f as HTMLInputElement).disabled);
    };
    // Re-measured on the same tick: a `pointAt` that moves on as the learner fills a row (the next empty cell) changes
    // on a value, not on a scroll, so nothing else would move the arrow or bring that cell into view.
    const said = () => { const w = steps[step]?.wrong?.() ?? []; setWrong((old) => (old.join("|") === w.join("|") ? old : w)); };
    // Answered before this card came: nothing was got right on it. Asked once per card, not here each time: a pick locks
    // once it is checked, and saving it builds the steps again.
    if (sealed.current.step !== step) sealed.current = { step, was: locked() };
    const right = () => { const el = steps[step]?.getEl(); return !sealed.current.was && ![...document.querySelectorAll(WRONG)].some((n) => el?.contains(n) || el?.parentElement?.contains(n)); };
    const id = window.setInterval(() => { const ok = when(); setReady(ok || locked()); setRightAt(ok && right() ? step : -1); said(); reposition(); }, 150);
    return () => { clearInterval(id); setReady(false); setWrong([]); };
  }, [active, step, steps, reposition]);

  useEffect(() => {
    if (!active) return;
    const sync = () => {
      const t = stepRef.current?.getEl();
      setTyping(!!t && !!document.activeElement && t.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName));
    };
    sync();
    const later = () => setTimeout(sync); // focus has not landed anywhere yet during focusout
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", later);
    return () => { document.removeEventListener("focusin", sync); document.removeEventListener("focusout", later); };
  }, [active, step]);

  // Reset when the tour closes so the next open appears cleanly (no stale hole).
  useEffect(() => {
    if (!active) return;
    return () => {
      setShown(false);
      setBox(OFFSCREEN);
      setPos(null);
      laid.current = null; tapped.current = null; flight.current = null;
      goal.current = { box: null, also: null };
      setRightAt(-1);
      sealed.current = { step: -1, was: false };
      lastRef.current = { box: null, pos: null };
      setTap(null);
      prevStep.current = -1;
    };
  }, [active]);

  // Stay glued through manual scroll / resize, coalesced to one measurement per frame — scroll
  // fires far faster than that, and it's capture-phase so every nested scroller feeds it.
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const onMove = () => {
      if (raf) return;
      // Drawn in this same frame: a frame late, the cursor trailed what it points at up and down the scroll.
      raf = requestAnimationFrame(() => { raf = 0; flushSync(() => reposition()); });
    };
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [active, reposition]);

  // Esc skips; arrows navigate.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (!required) cb.current.onClose(); return; }
      // Arrows only navigate the tour when the mentee isn't typing. The spotlight is now a hole
      // they can work through, so a cursor key inside a field it is pointing at means "move the
      // caret" — jumping to the next step there would throw away what they were mid-way through
      // writing the guidance for.
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const s = steps[step];
      if (e.key === "ArrowRight" && !s?.waitFor && (!s?.nextWhen || s.nextWhen())) cb.current.onStep(Math.min(steps.length - 1, step + 1));
      else if (e.key === "ArrowLeft" && steps.slice(0, step).some((x) => !x.skip?.())) cb.current.onStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, step, steps, required]);

  // The count is of the cards this learner is shown: a card passed over (`skip`) has no number, or the count jumps
  // "9 of 11" to "11 of 11" (tester, 3 Dec). Cards already seen keep theirs even if they would pass over now.
  const here = steps[step];
  if (!active ? seen.length : step === 0 && seen.some((i) => i !== 0)) setSeen([]);
  else if (active && here && !here.skip?.() && !seen.includes(step)) setSeen([...seen, step]);
  // The header tile: one half turn a card, forwards or back, and one more for a right answer. A card passed over turns nothing.
  const [tile, setTile] = useState<{ step: number; right: boolean; turns: number; faces: [IconName, IconName] }>({ step: -1, right: false, turns: 0, faces: ["sparkle", "sparkle"] });
  const right = rightAt === step;
  if (!active ? tile.step >= 0 : here && (tile.step !== step ? !here.skip?.() : tile.right !== right)) {
    const face = right ? TICK : here?.icon ?? "sparkle", turns = !active || tile.step < 0 ? 0 : tile.turns + (step < tile.step ? -1 : 1);
    setTile({ step: active ? step : -1, right, turns, faces: Math.abs(turns % 2) ? [tile.faces[0], face] : [face, tile.faces[1]] });
  }
  if (!active || typeof document === "undefined") return null;
  const current = steps[step];
  const at = seen.filter((i) => i < step).length; // 0-based place among the cards shown
  const total = at + 1 + steps.slice(step + 1).filter((x) => !x.skip?.()).length;
  const isLast = step === steps.length - 1;
  // Back only where there is a card to go back to: every earlier card passing over (a question answered, so the
  // cards that lead to it are done) leaves Back nowhere to land.
  const canBack = steps.slice(0, step).some((x) => !x.skip?.());
  const side: Side = pos?.side ?? "float";
  const floating = side === "float";
  // A phone card drawn short (phonePlace): its title and its buttons, "More" opening the rest. Opened up, it takes at
  // most a little over half the screen and its middle scrolls.
  const phone = window.innerWidth <= PHONE_W && box !== OFFSCREEN;
  const opened = phone && more === step;
  const short = phone && fit !== "full" && !opened;

  // Caret: a small white square turned 45° and half tucked under the card edge that faces the target.
  const caretPos: React.CSSProperties =
    pos && pos.side !== "float"
      ? pos.side === "top" || pos.side === "bottom"
        ? { left: pos.arrow - 7, [pos.side === "bottom" ? "top" : "bottom"]: -7 }
        : { top: pos.arrow - 7, [pos.side === "right" ? "left" : "right"]: -7 }
      : {};

  const later = total - at - 1;
  const away = side === "top" ? -1 : 1; // the stack's edge shows on the side away from the arrow

  return createPortal(
    <div ref={rootRef} data-guide-tour className="fixed inset-0 z-[70] pointer-events-none" style={over ? { zIndex: 80 } : undefined}>
      {/* The dim, one sheet with a hole for each lit thing (a targetless card has none), then an indigo ring and its
          halo round each. Its shapes are written by `drawLight`, in step with everything else that moves. */}
      <svg data-part="light" aria-hidden className="guide-dim absolute inset-0 h-full w-full pointer-events-none" fill="none">
        <path fillRule="evenodd" fill="rgba(15,23,42,0.62)" />
        <path stroke="#818CF8" strokeOpacity="0.25" strokeWidth="4" />
        <path stroke="#818CF8" strokeWidth="3" />
        <path stroke="#818CF8" strokeOpacity="0.22" strokeWidth="3" />
        <path stroke="#818CF8" strokeWidth="2" />
      </svg>
      {/* Waiting for the learner: the lit control breathes three times, then rests. */}
      {asks && shown && !typing && box !== OFFSCREEN && (
        <div key={step} aria-hidden className="guide-breathe absolute rounded-xl" style={{ ...box, "--bx": 1 + 16 / box.width, "--by": 1 + 16 / box.height } as React.CSSProperties} />
      )}
      {/* Invisible blocker, with a hole in it. Everything outside the spotlight swallows clicks, so
          the page can't be nudged by accident and a stray click never skips the step — but the lit
          element itself stays live: a walkthrough that says "name the role you're asking" has to
          let them type it there and then, or it is a slideshow. Four rects around the box rather
          than a clip-path: the arithmetic is the box we have already measured. */}
      {box === OFFSCREEN ? (
        <div className="absolute inset-0 pointer-events-auto" onClick={swallow} />
      ) : (
        <>
          <div className="absolute left-0 right-0 top-0 pointer-events-auto" style={{ height: Math.max(0, box.top) }} onClick={swallow} />
          <div className="absolute left-0 right-0 bottom-0 pointer-events-auto" style={{ top: box.top + box.height }} onClick={swallow} />
          <div className="absolute left-0 pointer-events-auto" style={{ top: box.top, height: box.height, width: Math.max(0, box.left) }} onClick={swallow} />
          <div className="absolute right-0 pointer-events-auto" style={{ top: box.top, height: box.height, left: box.left + box.width }} onClick={swallow} />
        </>
      )}
      {/* A "do it" step: a cursor taps the lit control once, so the step shows where to click rather than
          saying it, then rests just off it. Clicks pass straight through it. */}
      {pointing && tap && (
        <div aria-hidden data-guide-pointer className="absolute pointer-events-none" style={{ left: tap.left, top: tap.top }}>
          <div data-part="pointer">
            <div key={`${step}.${tap.hop}`} className="guide-tap">
              {SPARKS.map((a) => (
                <span key={a} className="absolute left-0 top-0 h-0 w-0" style={{ transform: `rotate(${a}deg)` }}>
                  <span className="guide-spark absolute left-0 -top-px block h-[2.5px] w-2 rounded-full bg-[#6366F1]" />
                </span>
              ))}
              {/* A classic arrow-with-tail pointer, indigo inside a white keyline so it reads on the
                  dark toolbar and on white rows alike. Tip at (3, 2) of the 24 box. */}
              <svg className="guide-pointer absolute -left-[3.5px] -top-[2.3px] drop-shadow-[0_3px_4px_rgba(15,23,42,0.4)]" width="28" height="28" viewBox="0 0 24 24">
                <path d="M3 2v19l5.2-4.7 3.4 7.3 3.3-1.5-3.3-7.1h7z" fill="#4338CA" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      )}
      {/* The card's outer box: placed and measured, and never transformed. Its inside travels, turns and stretches. */}
      <div
        ref={tipRef}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: TIP_W,
          maxHeight: opened ? (window.innerHeight / appZoom()) * 0.55 : current.low && window.innerWidth <= PHONE_W ? (window.innerHeight / appZoom()) * 0.5 : window.innerHeight / appZoom() - 2 * MARGIN,
          top: (pos?.top ?? window.innerHeight / 2) + off.y,
          left: (pos?.left ?? (window.innerWidth - TIP_W) / 2) + off.x,
          opacity: shown ? 1 : 0,
        }}
        className="absolute pointer-events-auto flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={`Guide: ${current.title}`}
        data-form={short ? "short" : opened ? "opened" : "full"}
      >
       <div data-part="travel" className="flex min-h-0 flex-col [perspective:1000px]">
        <div data-part="turn" className="relative flex min-h-0 flex-col [transform-style:preserve-3d]">
        {/* The sheet, and behind it the edges of the cards still to come: two at most, one, then none on the last. */}
        <div data-part="sheet" aria-hidden className="absolute inset-0 origin-top [transform-style:preserve-3d]">
          {[2, 1].map((n) => (
            <span key={n} data-guide-stack className="guide-stack absolute inset-0 rounded-[14px] border border-[#A5ABEB] bg-[#DDE0FA]" style={{ opacity: later >= n ? 1 : 0, transform: `translateZ(${-n * 12}px) translateY(${later >= n ? away * n * 7 : 0}px) scaleX(${1 - n * 0.025})` }} />
          ))}
          <span className="absolute inset-0 rounded-[14px] bg-white shadow-[0_12px_32px_rgba(17,24,39,0.28)]" />
        </div>
        {!floating && !off.x && !off.y && <span key={`${step}.${side}`} className="guide-caret absolute h-3.5 w-3.5 rotate-45 rounded-[2px] bg-white" style={caretPos} aria-hidden />}

        {/* header: icon tile, "Guide · Step X of N" over the title, close */}
        <div data-guide-drag onPointerDown={dragCard} title="Drag to move this card" className={`relative shrink-0 flex cursor-grab touch-none select-none gap-3 active:cursor-grabbing ${short ? "items-center px-4 pt-3" : "items-start px-5 pt-5"}`}>
          <Tile turns={tile.turns} faces={tile.faces} small={short} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-[0.09em] uppercase text-[#4338CA] tabular-nums">Guide · Step {at + 1} of {total}</p>
            {short ? (
              <h3 key={step} className="guide-line line-clamp-2 text-[15px] font-bold tracking-[-0.012em] text-[#111827] leading-snug">{current.title}</h3>
            ) : (
              <h3 key={step} className="guide-line mt-0.5 text-[18px] font-bold tracking-[-0.012em] text-[#111827] leading-snug" style={{ textWrap: "balance" }}>{current.title}</h3>
            )}
          </div>
          {!required && <button onClick={onClose} aria-label="Skip guide" className="focus-ring shrink-0 -mr-1.5 -mt-1 w-7 h-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer">
            <Icon name="x" size={16} />
          </button>}
        </div>

        {/* The middle scrolls when a long card would not fit the screen; header and controls stay put. */}
        {/* Drawn short, the text is still read out: only its picture is held back until "More". */}
        <div key={step} data-part="body" className={short ? "sr-only" : "relative min-h-0 overflow-y-auto"}>
          <GuideLines body={current.body} intro={!!current.steps?.length} />
          <GuideBody steps={current.steps} tips={current.tips} from={sentences(current.body).length + 1} />
          {/* Why Next is still locked, in words: a wrong value looked the same as a right one (tester report, 3 Dec 2026). */}
          {!!current.nextWhen && !ready && wrong.length > 0 && (
            <div data-guide-wrong role="status" className="mx-5 mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[13.5px] leading-[1.5] text-[#78350F]">
              <b className="block text-[10.5px] font-bold uppercase tracking-[0.08em]">Next is locked because</b>
              {wrong.map((w) => <Said key={w} text={w} as="div" />)}
            </div>
          )}
          {current.demo && <div className="guide-line px-5" style={line(5)}>{current.demo}</div>}
        </div>
        {(current.waitFor || current.nextWhen) && <p className="sr-only">{current.doIt ?? "Do it now to continue"}</p>}

        {/* footer: progress dots and count left, controls right */}
        <div data-part="foot" className={`relative shrink-0 flex items-center justify-between gap-3 rounded-b-[14px] border-t border-[#EEF0F3] bg-white ${short ? "mt-2.5 px-4 pt-2 pb-2.5" : "mt-4 px-5 pt-3.5 pb-4"}`}>
          {phone && (short || opened) ? (
            <button onClick={() => setMore(opened ? -1 : step)} aria-expanded={opened} className="focus-ring h-9 -ml-1.5 px-1.5 rounded-lg text-[#4338CA] hover:bg-[#F1F2FF] text-[13.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors">
              {opened ? "Less" : "More"} <Icon name="chevronDown" size={14} className={opened ? "" : "rotate-180"} />
            </button>
          ) : <div className="flex items-center gap-2 min-w-0">
            {/* Every dot is the long one, clipped to a dot until its turn, so the row stretches without a layout. */}
            <div data-guide-dots className="relative h-1.5 min-w-0 overflow-hidden" style={{ width: total * 11 + 9 }}>
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`guide-dot absolute left-0 top-0 h-1.5 w-5 ${i === at ? "bg-[#4338CA]" : i < at ? "bg-[#A5B4FC]" : "bg-[#DFE2EA]"}`} style={{ transform: `translateX(${i * 11 + (i > at ? 14 : 0)}px)`, clipPath: `inset(0 ${i === at ? 0 : 14}px 0 0 round 3px)` }} />
              ))}
            </div>
            <span className="shrink-0 text-[12px] text-[#6B7280] tabular-nums">{at + 1} / {total}</span>
          </div>}
          <div className="flex items-center gap-1 shrink-0">
            {canBack ? (
              <button onClick={() => onStep(step - 1)} className="focus-ring h-9 px-2.5 rounded-lg text-[#4B5563] hover:text-slate-900 hover:bg-slate-100 text-[13.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors">
                <Icon name="arrowLeft" size={14} /> Back
              </button>
            ) : required ? null : (
              <button onClick={onClose} className="focus-ring h-9 px-2.5 rounded-lg text-[#4B5563] hover:text-slate-900 hover:bg-slate-100 text-[13.5px] font-semibold cursor-pointer transition-colors">
                Skip
              </button>
            )}
            {/* A "do it" step whose target never appeared (the work is already done, or this state has no
                such control) still gets Next, so the guide can always be finished. */}
            {(!current.waitFor || box === OFFSCREEN) && <button
              onClick={() => {
                if (isLast || typeof current.away === "function") ending.current = "form";
                if (typeof current.away === "function") { onClose(); onAway?.(current.away); } else if (isLast) onClose(); else onStep(step + 1);
              }}
              disabled={!!current.nextWhen && !ready && box !== OFFSCREEN}
              title={current.nextWhen && !ready ? current.doIt : undefined}
              className="focus-ring disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:active:scale-100 h-9 px-4 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] active:scale-[0.97] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-[background-color,transform] duration-150"
            >
              {isLast || typeof current.away === "function" ? "Got it" : "Next"} <Icon name={isLast || typeof current.away === "function" ? "check" : "arrowRight"} size={14} strokeWidth={isLast ? 3 : 2} />
            </button>}
          </div>
        </div>
        </div>
       </div>
      </div>
    </div>,
    document.body,
  );
}
