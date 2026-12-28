"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import m from "./site-motion.module.css";

// The public site's one WebGL scene: the 93 Annex A controls of ISO/IEC 27001:2022 as blocks set in a floor, each with
// its own number. They stand up when the page opens, a check passes over them every few seconds and lifts each one it
// reaches, and the blocks under the pointer rise to it. Scrolling lifts the camera until the floor is seen as a plan,
// which is how the section below (control-wall.tsx) shows it. mode "close": the same floor, every block up.
// Decoration (aria-hidden); the readable list is control-wall.tsx. Loaded only on a desktop with a mouse and motion allowed.

const THEMES: [number, number][] = [[5, 37], [6, 8], [7, 14], [8, 34]];
const IDS = THEMES.flatMap(([t, n]) => Array.from({ length: n }, (_, i) => `${t}.${i + 1}`));
const COLS = 16;
const STEP = 2.35;
const SIZE = 2.06;
const TALL = 3;
const BG = 0x17153f;
const PASS = 8; // seconds between checks

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const out = (n: number) => 1 - (1 - clamp(n)) ** 4;

/** Every block's top face on one sheet, ten by ten. */
function tops() {
  const c = document.createElement("canvas");
  c.width = c.height = 1280;
  const g = c.getContext("2d")!;
  g.textBaseline = "middle";
  IDS.forEach((id, i) => {
    const x = (i % 10) * 128, y = Math.floor(i / 10) * 128;
    g.fillStyle = "#c9cbff";
    g.fillRect(x, y, 128, 128);
    g.fillStyle = "#a3a2f0";
    g.fillRect(x + 3, y + 3, 122, 122);
    g.fillStyle = "#ffffff";
    g.font = "600 34px ui-monospace, Menlo, Consolas, monospace";
    g.fillText(id, x + 14, y + 30);
    g.fillStyle = "rgba(255,255,255,.5)";
    g.fillRect(x + 14, y + 92, 58 + ((i * 37) % 40), 6);
    g.fillRect(x + 14, y + 105, 34 + ((i * 23) % 30), 6);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default function ControlFloorGL({ mode = "hero" }: { mode?: "hero" | "close" }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    let gl: THREE.WebGLRenderer;
    try {
      gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the ruled ground stays
    }
    el.appendChild(gl.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BG, 20, 46);
    const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    sun.position.set(-9, 14, 7);
    scene.add(sun);

    const floorGeo = new THREE.PlaneGeometry(160, 120).rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({ color: BG });
    scene.add(new THREE.Mesh(floorGeo, floorMat));

    const map = tops();
    const side = new THREE.MeshLambertMaterial({ color: 0x3f3ab0 });
    const low = new THREE.Color(0x4541a0), high = new THREE.Color(0xa5a2ff);
    const rows = Math.ceil(IDS.length / COLS);
    const blocks = IDS.map((_, i) => {
      const geo = new THREE.BoxGeometry(SIZE, TALL, SIZE);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      const u = (i % 10) / 10, v = 1 - (Math.floor(i / 10) + 1) / 10;
      for (let k = 8; k < 12; k++) uv.setXY(k, u + uv.getX(k) * 0.1, v + uv.getY(k) * 0.1); // vertices 8 to 11: the top face
      const top = new THREE.MeshLambertMaterial({ map, color: low });
      const mesh = new THREE.Mesh(geo, [side, side, top, side, side, side]);
      const col = i % COLS, row = Math.floor(i / COLS);
      mesh.position.set((col - (COLS - 1) / 2) * STEP, -TALL, 5 - row * STEP);
      scene.add(mesh);
      return { mesh, top, geo, h: 0, rest: 0.18 + (((i * 71) % 29) / 29) * 0.62, wait: (rows - 1 - row) * 0.09 + ((i * 53) % 17) / 40 };
    });

    const scale = () => el.getBoundingClientRect().width / el.clientWidth || 1; // the page's CSS zoom
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      gl.setPixelRatio(Math.min(2, devicePixelRatio * scale()));
      gl.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const ptr = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(), at = new THREE.Vector3(99, 0, 99);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
    let px = 0, inside = false;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(); // a ratio of two screen measures, so the zoom cancels
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      inside = Math.abs(ptr.x) <= 1 && Math.abs(ptr.y) <= 1;
    };
    addEventListener("pointermove", move, { passive: true });

    let last = 0, t = 0, fly = 0;
    const look = new THREE.Vector3();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      t += dt;
      const k = 1 - Math.exp(-dt * 7);
      const box = el.getBoundingClientRect();
      if (mode === "hero") fly += (clamp(-box.top / box.height) - fly) * k;
      px += ((inside ? ptr.x : 0) - px) * k * 0.4;

      if (mode === "hero") {
        const f = fly * fly * (3 - 2 * fly);
        cam.position.set(px * 1.4, 6.6 + f * 20, 18.5 - f * 17);
        look.set(px * 0.5, 1.9 - f * 2, -4 + f * 2.5);
      } else {
        const a = -0.5 + Math.sin(t * 0.12) * 0.22 + px * 0.12;
        cam.position.set(Math.sin(a) * 21, 10.5, Math.cos(a) * 21 - 1);
        look.set(0, 0.6, -1);
      }
      cam.lookAt(look);
      cam.updateMatrixWorld();
      at.set(99, 0, 99);
      if (inside) { ray.setFromCamera(ptr, cam); ray.ray.intersectPlane(plane, at); }

      const pass = ((t % PASS) / PASS) * 62 - 30; // the check's front, left to right
      for (const b of blocks) {
        const { x, z } = b.mesh.position;
        const up = out((t - 0.2 - b.wait) / 0.9);
        const hit = t > 2 ? Math.exp(-(((x + z * 0.5 - pass) / 2.4) ** 2)) : 0;
        const near = Math.exp(-((x - at.x) ** 2 + (z - at.z) ** 2) / 7);
        const goal = up * ((mode === "close" ? 0.5 + b.rest : b.rest) + hit * 0.75 + near * 1.25);
        b.h += (goal - b.h) * k;
        b.mesh.position.y = b.h - TALL / 2 - 0.02;
        b.top.color.copy(low).lerp(high, clamp((b.h - 0.35) / 1.3));
      }
      gl.render(scene, cam);
      el.dataset.ready = "true";
    };

    // Runs only while the scene is on screen and the tab is visible.
    let on = false;
    const sync = () => { last = 0; gl.setAnimationLoop(on && !document.hidden ? frame : null); };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      gl.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
      blocks.forEach((b) => { b.geo.dispose(); b.top.dispose(); });
      [floorGeo, floorMat, map, side].forEach((x) => x.dispose());
      gl.dispose();
      gl.forceContextLoss(); // dispose() alone leaves the WebGL context alive
      gl.domElement.remove();
    };
  }, [mode]);

  return <div ref={host} aria-hidden className={m.floor} />;
}
