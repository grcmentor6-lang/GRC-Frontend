"use client";

import { useEffect, useRef } from "react";
import { HALL_FRAGMENT, HALL_VERTEX } from "./hall-shader";
import { isStill, onStill } from "./site-fx";

/** The data hall under audit (owner's landing design): a sheet of light moves down the racks and their warning lights turn
 *  from amber to green behind it. One shader on a canvas; it draws at a lower size on a slow machine, only while in view,
 *  and once when motion is off. Without WebGL the still picture behind it (site.module.css .hall) is what you see. */
export function Hall() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, area = canvas.parentElement!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) { canvas.style.display = "none"; return; }
    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, HALL_VERTEX], [gl.FRAGMENT_SHADER, HALL_FRAGMENT]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(program, sh);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.style.display = "none"; return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const [R, M, T, Z] = ["R", "M", "T", "Z"].map((n) => gl.getUniformLocation(program, n));

    let t = 0, scale = Math.min(devicePixelRatio || 1, 1.25), last = 0, raf = 0, seen = false, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, n = 0;
    const draw = () => {
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const k = Math.min(scale, 900 / ch, 1700 / cw), w = Math.round(cw * k), h = Math.round(ch * k);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(R, w, h);
      gl.uniform2f(M, mx, my);
      gl.uniform1f(T, t);
      gl.uniform1f(Z, t * 0.3 + 1.2 + ((t * 0.75) % 7.5));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      raf = 0;
      if (!seen) return;
      const dt = last ? now - last : 16;
      last = now;
      if (dt < 300) { t += Math.min(dt, 60) / 1000; if (++n > 8) slow = slow * 0.9 + dt * 0.1; }
      if (n > 25 && slow > 30 && scale > 0.38) { scale *= 0.8; n = 0; slow = 0; }
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      draw();
      if (!isStill()) raf = requestAnimationFrame(loop);
    };
    const kick = () => { last = 0; if (!raf && seen) raf = requestAnimationFrame(loop); };
    const steer = (e: PointerEvent) => {
      if (e.pointerType === "touch" || isStill()) return;
      const b = area.getBoundingClientRect();
      tx = ((e.clientX - b.left) / b.width - 0.5) * 2;
      ty = (0.5 - (e.clientY - b.top) / b.height) * 2;
    };
    const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; kick(); }, { rootMargin: "60px" });
    io.observe(canvas);
    const ro = new ResizeObserver(() => isStill() && kick());
    ro.observe(canvas);
    const off = onStill(kick);
    area.addEventListener("pointermove", steer);
    return () => {
      seen = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); off();
      area.removeEventListener("pointermove", steer);
      gl.deleteProgram(program); // not loseContext(): a remount gets this same context back from the same canvas
    };
  }, []);
  return <canvas ref={ref} role="img" aria-label="A data hall being audited. A sheet of light moves past the server racks, and warning lights turn from amber to green behind it." />;
}
