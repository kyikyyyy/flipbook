"use client";

import { useEffect, useRef } from "react";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

const SPACING = 19;
const SIGMA = 76;
const LIFE = 560; // ms
const R_MAX = 6.4;
const INFLUENCE_RADIUS = SIGMA * 2.5;

/**
 * Jejak kursor bergaya halftone: grid titik yang membesar di dekat lintasan
 * pointer lalu mengecil perlahan. Dicampur dengan `mix-blend-mode: exclusion`
 * sehingga titik putih membalik warna latar (terang di atas gelap, gelap di
 * atas kertas terang). Hanya aktif untuk pointer mouse (hover: hover).
 */
export default function HalftoneTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    const pts: TrailPoint[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const frame = () => {
      raf = 0;
      const now = performance.now();
      while (pts.length && now - pts[0].t > LIFE * 1.6) pts.shift();
      ctx.clearRect(0, 0, w, h);
      if (!pts.length) return;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const gx0 = Math.max(0, Math.floor((minX - INFLUENCE_RADIUS) / SPACING));
      const gx1 = Math.min(Math.floor(w / SPACING), Math.ceil((maxX + INFLUENCE_RADIUS) / SPACING));
      const gy0 = Math.max(0, Math.floor((minY - INFLUENCE_RADIUS) / SPACING));
      const gy1 = Math.min(Math.floor(h / SPACING), Math.ceil((maxY + INFLUENCE_RADIUS) / SPACING));
      const r2 = INFLUENCE_RADIUS * INFLUENCE_RADIUS;
      const twoSigma2 = 2 * SIGMA * SIGMA;

      ctx.fillStyle = "#ffffff";
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const cx = gx * SPACING + SPACING * 0.5;
          const cy = gy * SPACING + SPACING * 0.5;
          let best = 0;
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const dx = cx - p.x;
            const dy = cy - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > r2) continue;
            const age = now - p.t;
            if (age > LIFE) continue;
            const fade = 1 - age / LIFE;
            const inf = Math.exp(-d2 / twoSigma2) * fade * fade;
            if (inf > best) best = inf;
          }
          if (best < 0.05) continue;
          const radius = R_MAX * Math.sqrt(best);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      let alive = false;
      for (const p of pts) {
        if (now - p.t < LIFE) {
          alive = true;
          break;
        }
      }
      if (alive) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      const last = pts[pts.length - 1];
      // Isi celah antar-event agar trail tetap mulus saat pointer bergerak cepat.
      if (last) {
        const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        const steps = Math.min(6, Math.floor(dist / 22));
        for (let s = 1; s <= steps; s++) {
          const k = s / (steps + 1);
          pts.push({ x: last.x + (e.clientX - last.x) * k, y: last.y + (e.clientY - last.y) * k, t: now });
        }
      }
      pts.push({ x: e.clientX, y: e.clientY, t: now });
      if (pts.length > 64) pts.splice(0, pts.length - 64);
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.relatedTarget === null) {
        // pointer keluar jendela → biarkan trail memudar
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="halftone-canvas" aria-hidden="true" />;
}
