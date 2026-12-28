"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import css from "./landing.module.css";
import { pointer } from "./pointer";

// The page's one 3D world: a field of control cards standing on a ruled floor, receding to a horizon. It is seen twice.
//   hero:  the cards stand up out of the floor, a scan line passes down the field about every 7 seconds and lifts each
//          card it crosses, and scrolling away flies the camera on into the field.
//   close: the same field at the foot of the page, and one card rises out of it and turns to face the reader.
// Decoration only (aria-hidden): the cards carry bars, not words, so nothing here is content. The readable control is
// DOM (control-card.tsx). Loaded lazily, and only on a desktop with a mouse and motion allowed (hero-card.tsx).
// ponytail: plain three.js, one instanced mesh per card face; react-three-fiber would add two packages for one scene.

export type FieldMode = "hero" | "close";

const VIEW = {
  // lanes sit right of the headline; the view offset puts the horizon behind the open control
  hero: { bg: 0x1a1740, lanes: [-5.5, 0, 5.5, 11, 16.5], speed: 0.6, shift: [-0.22, 0.3] },
  close: { bg: 0x1a1740, lanes: [-8.5, -3, 2.5, 8, 13.5], speed: 0.3, shift: [-0.2, 0.26] },
};
const ROWS = 15;
const GAP = 6; // depth between rows
const NEAR = 5;
const DEPTH = ROWS * GAP;
const FLOOR = -6.4; // the field runs along a floor below the eye, so it climbs the screen toward the horizon
const SCAN = 7; // seconds between scan lines

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (n: number) => 1 - (1 - clamp(n)) ** 4;

/** A control card's face: a reference chip, a title, a rule, and a column of evidence lines with a tick box each. */
function cardTexture(accent: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const g = c.getContext("2d")!;
  const bar = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  bar(0, 0, 512, 320, "#28246e");
  g.strokeStyle = "#5a55b8";
  g.lineWidth = 4;
  g.strokeRect(2, 2, 508, 316);
  bar(0, 64, 512, 2, "#37338a");
  bar(28, 22, 96, 22, accent);
  bar(396, 28, 88, 10, "#8f8cc9");
  bar(28, 92, 330, 20, "#e8e7fb");
  bar(28, 124, 210, 12, "#aeabdf");
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = "#8f8cc9";
    g.lineWidth = 3;
    g.strokeRect(29, 170 + i * 34, 16, 16);
    bar(64, 174 + i * 34, 160 + ((i * 97) % 220), 9, "#9d9ad2");
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A soft bright line across the floor, for the scan. */
function lineTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(129,140,248,0)");
  grad.addColorStop(0.75, "rgba(129,140,248,0.35)");
  grad.addColorStop(0.9, "rgba(199,210,254,1)");
  grad.addColorStop(1, "rgba(129,140,248,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

export default function FieldGL({ mode = "hero" }: { mode?: FieldMode }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const { bg, lanes, speed, shift } = VIEW[mode];
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the still composition stays
    }
    // The page is drawn with CSS zoom (--app-zoom, then .site-zoom on the public pages): the canvas is measured in
    // layout pixels and painted scaled, so the buffer is sized by the true scale. Capped at 2 device pixels.
    const scale = () => (el.getBoundingClientRect().width / el.clientWidth) || 1;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio * scale()));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(bg, 18, 92);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

    // a card is a thin slab: its edges catch the light, its face carries the bars
    const slab = new THREE.BoxGeometry(3.4, 2.125, 0.09);
    const edge = new THREE.MeshBasicMaterial({ color: 0x7c78e0 });
    const faces = ["#c7d2fe", "#6366f1", "#6b67b0"].map((accent) => new THREE.MeshBasicMaterial({ map: cardTexture(accent) }));
    const perVariant = Math.ceil((lanes.length * ROWS) / 3);
    const variants = faces.map((face) => {
      const mesh = new THREE.InstancedMesh(slab, [edge, edge, edge, edge, face, edge], perVariant);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, new THREE.Color()); // so the shader compiled ahead is the one with per-card colour
      mesh.frustumCulled = false; // the instances move every frame; the bounding sphere is computed once
      scene.add(mesh);
      return mesh;
    });
    // each card: its lane, its place in the field, a small fixed offset so the rows are not a grid
    const cards = lanes.flatMap((x, l) => Array.from({ length: ROWS }, (_, r) => {
      const n = l * ROWS + r;
      return { x: x + (((n * 37) % 11) - 5) * 0.09, d0: r * GAP + (l % 2) * (GAP / 2), lag: ((n * 53) % 17) / 17, mesh: variants[n % 3], i: Math.floor(n / 3) };
    }));

    // the floor is a ruled sheet: lines across it, two units apart, like the rows of a register
    const rules: number[] = [];
    for (let d = 0; d <= DEPTH + 10; d += 2) rules.push(-46, FLOOR - 1.3, -d, 46, FLOOR - 1.3, -d);
    const ruleGeo = new THREE.BufferGeometry();
    ruleGeo.setAttribute("position", new THREE.Float32BufferAttribute(rules, 3));
    const ruleMat = new THREE.LineBasicMaterial({ color: 0x4a45a8, transparent: true, opacity: 0.32 });
    const floor = new THREE.LineSegments(ruleGeo, ruleMat);
    scene.add(floor);

    const lineGeo = new THREE.PlaneGeometry(92, 9).rotateX(-Math.PI / 2);
    const lineMat = new THREE.MeshBasicMaterial({ map: lineTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.position.y = FLOOR - 1.28;
    scene.add(line);

    // close: the one card that comes to you
    const pick = mode === "close" ? new THREE.Mesh(slab, [edge, edge, edge, edge, faces[0], edge]) : null;
    if (pick) scene.add(pick);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio * scale()));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, shift[0] * w, shift[1] * h, w, h);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const m = new THREE.Object3D();
    const tint = new THREE.Color();
    let last = 0, t = 0, cx = 0, cy = 0, rise = 0, fly = 0, shown = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      t += dt;
      const box = el.getBoundingClientRect(); // screen pixels on both sides of each ratio below, so the zoom cancels
      const view = window.innerHeight;
      const k = 1 - Math.exp(-dt * 7); // the same glide at any frame rate
      cx += (pointer.x * 1.5 - cx) * k * 0.5;
      cy += (pointer.y * 0.8 - cy) * k * 0.5;
      if (mode === "hero") fly += (clamp(-box.top / box.height) - fly) * k;
      else rise += (clamp(((view - box.top) / box.height - 0.35) / 0.6) - rise) * k * 0.6;

      const scan = NEAR + ((t % SCAN) / SCAN) * (DEPTH + 14) - 6;
      line.position.z = -scan;
      lineMat.opacity = 0.8 * clamp(1.15 - scan / 80) * clamp(t - 1);

      for (const c of cards) {
        const d = NEAR + ((((c.d0 - t * speed) % DEPTH) + DEPTH) % DEPTH);
        const up = easeOut((t - 0.15 - (d / DEPTH) * 1.1 - c.lag * 0.35) / 1.1); // stands up out of the floor, near rows first
        const near = clamp((d - NEAR) / 9); // the front row sinks into the floor, so it never pops out
        const hit = Math.exp(-(((d - scan) / 2.6) ** 2));
        m.position.set(c.x, FLOOR - (1 - near) ** 2 * 7 - (1 - up) * 1.6 + hit * 0.55, -d);
        m.rotation.set((up - 1) * 1.5 + (near - 1) * 0.9, -0.28 - hit * 0.22, 0);
        // On indigo a card cannot fade to black as it passes under the eye: it would read as a hole in the floor. It
        // shrinks into the floor instead, and never goes darker than the ground it stands on.
        m.scale.setScalar(0.02 + 0.98 * Math.min(1, near * 2.2));
        m.updateMatrix();
        c.mesh.setMatrixAt(c.i, m.matrix);
        c.mesh.setColorAt(c.i, tint.setScalar((0.42 + 0.58 * Math.min(1, near * 1.6)) * (0.35 + 0.65 * up) * (0.62 + hit * 0.5)));
      }
      for (const v of variants) { v.instanceMatrix.needsUpdate = true; v.instanceColor!.needsUpdate = true; }
      floor.position.z = (t * speed) % 2;

      if (pick) {
        const r = easeOut(rise);
        pick.position.set(3 + r * 0.2, FLOOR + r * 4.7 + Math.sin(t * 0.9) * 0.08 * r, -16 + r * 15.5);
        pick.rotation.set((1 - r) * -1.2 + cy * 0.1, -0.42 + (1 - r) * 2.6 + cx * 0.16, (1 - r) * 0.2);
      }
      camera.position.set(cx, -cy + fly * 3, 10 - fly * 16);
      camera.lookAt(cx * 0.3, -cy * 0.3 - fly * 2, -40);
      renderer.render(scene, camera);
      if (!shown) { shown = true; el.dataset.ready = "true"; }
    };

    // run only while the scene is on screen and the tab is visible
    let onScreen = false;
    const sync = () => {
      last = 0;
      renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
    };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); });
    // one frame is drawn now, before the scene is on screen: the first one is slow (shaders, textures)
    let gone = false;
    renderer.compileAsync(scene, camera).then(() => {
      if (gone) return;
      frame(0);
      io.observe(el);
    });
    document.addEventListener("visibilitychange", sync);

    return () => {
      gone = true;
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      variants.forEach((v) => v.dispose());
      [...faces, lineMat].forEach((x) => { x.map?.dispose(); x.dispose(); });
      [slab, ruleGeo, lineGeo, edge, ruleMat].forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss(); // dispose() alone leaves the WebGL context alive
      renderer.domElement.remove();
    };
  }, [mode]);

  return <div ref={host} aria-hidden className={css.field} />;
}
