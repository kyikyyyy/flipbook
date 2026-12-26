"use client";

/**
 * Texture pipeline: font → gambar → 7 kanvas halaman → THREE.CanvasTexture.
 * Dipakai oleh scene 3D (Book) dan galeri /preview.
 */
import { useEffect, useState } from "react";
import * as THREE from "three";
import SCRAPBOOK from "@/content/scrapbook";
import { assetUrl } from "./asset";
import { SIDE_ORDER, type RenderMode } from "./types";
import { collectPhotoSrcs, renderPageToCanvas } from "./renderPage";

const FONT_SPECS = [
  "600 48px Fraunces Variable",
  "italic 600 48px Fraunces Variable",
  "700 48px Fraunces Variable",
  "italic 700 48px Fraunces Variable",
  "400 48px Kalam",
  "700 48px Kalam",
  "400 48px Plus Jakarta Sans Variable",
  "700 48px Plus Jakarta Sans Variable",
];

const SAMPLE = "AaBbKkQq0189—…&?!";

let fontsPromise: Promise<void> | null = null;

export function ensureFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return Promise.resolve();
  if (!fontsPromise) {
    fontsPromise = (async () => {
      try {
        await Promise.all(FONT_SPECS.map((spec) => document.fonts.load(spec, SAMPLE).catch(() => [])));
        await document.fonts.ready;
      } catch {
        /* font gagal dimuat → fallback sistem */
      }
    })();
  }
  return fontsPromise;
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn(`[scrapbook] gagal memuat foto: ${src}`);
      resolve(null);
    };
    img.src = src;
  });
}

export async function loadImages(srcs: string[]): Promise<Map<string, HTMLImageElement | null>> {
  const results = await Promise.all(srcs.map((s) => loadImage(assetUrl(s))));
  const map = new Map<string, HTMLImageElement | null>();
  srcs.forEach((s, i) => map.set(s, results[i]));
  return map;
}

/** Render 7 halaman ke PNG lossless (untuk /preview atau unduh). */
export async function renderAllPageBlobs(mode: RenderMode): Promise<Blob[]> {
  await ensureFonts();
  const images = await loadImages(collectPhotoSrcs(SCRAPBOOK, mode));
  const blobs: Blob[] = [];
  for (let i = 0; i < SIDE_ORDER.length; i++) {
    const c = renderPageCanvas(i, images, mode);
    const blob = await new Promise<Blob>((resolve, reject) => {
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal membuat PNG halaman"))), "image/png");
    });
    // Lepaskan memori kanvas segera setelah PNG terbentuk.
    c.width = 0;
    c.height = 0;
    blobs.push(blob);
  }
  return blobs;
}

/** Titik sampel kertas: halaman lengkap selalu opak di semua titik ini. */
const PAPER_PROBES: [number, number][] = [
  [0.02, 0.02],
  [0.98, 0.02],
  [0.02, 0.98],
  [0.98, 0.98],
  [0.5, 0.02],
  [0.5, 0.5],
  [0.5, 0.98],
  [0.02, 0.5],
  [0.98, 0.5],
];

function pageIsComplete(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  return PAPER_PROBES.every(([fx, fy]) => {
    const x = Math.min(canvas.width - 1, Math.floor(fx * canvas.width));
    const y = Math.min(canvas.height - 1, Math.floor(fy * canvas.height));
    const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data;
    // Cek warna juga, bukan cuma alpha: reset kanvas bisa menyisakan hitam opak.
    return a === 255 && r + g + b > 60;
  });
}

/** Render satu sisi; ulangi sekali bila kertas hilang sebagian (kanvas direset browser). */
function renderPageCanvas(
  index: number,
  images: Map<string, HTMLImageElement | null>,
  mode: RenderMode,
): HTMLCanvasElement {
  for (let attempt = 0; attempt < 2; attempt++) {
    const c = document.createElement("canvas");
    renderPageToCanvas(c, index, SCRAPBOOK, images, mode);
    if (pageIsComplete(c)) return c;
    console.warn(`[scrapbook] halaman ${index + 1} tidak lengkap, render ulang`);
  }
  throw new Error(`Halaman ${index + 1} gagal dirender lengkap`);
}

/* -------------------------------------------------------------------------- */
/*  Endpaper (sisi belakang tiap lembar di mode single)                        */
/* -------------------------------------------------------------------------- */

function makeEndpaperCanvas(): HTMLCanvasElement {
  const scale = 0.8;
  const W = 1000;
  const H = 1428;
  const c = document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#2a78ad");
  g.addColorStop(0.5, "#1e5f8f");
  g.addColorStop(1, "#174a73");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle cloth weave.
  ctx.strokeStyle = "rgba(234, 246, 255, 0.05)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 6) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 6) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Centre ornament: thin rings + 18.
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.strokeStyle = "rgba(138, 216, 255, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 172, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(138, 216, 255, 0.78)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 148, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(234, 246, 255, 0.86)";
  ctx.font = "italic 700 156px 'Fraunces Variable', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("18", 0, 8);
  ctx.restore();

  // Corner fleurons.
  ctx.strokeStyle = "rgba(138, 216, 255, 0.34)";
  ctx.lineWidth = 2;
  for (const [cx, cy] of [
    [110, 140],
    [W - 110, 140],
    [110, H - 140],
    [W - 110, H - 140],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gutter shade on both edges.
  for (const side of [0, 1]) {
    const lg = side === 0 ? ctx.createLinearGradient(0, 0, 120, 0) : ctx.createLinearGradient(W, 0, W - 120, 0);
    lg.addColorStop(0, "rgba(5,22,40,0.42)");
    lg.addColorStop(1, "rgba(5,22,40,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(side === 0 ? 0 : W - 120, 0, 120, H);
  }
  return c;
}

function makeEndpaperTexture(): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(makeEndpaperCanvas());
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* -------------------------------------------------------------------------- */
/*  Hook                                                                       */
/* -------------------------------------------------------------------------- */

export interface BookTextures {
  mode: RenderMode;
  /** 7 tekstur sesuai SIDE_ORDER: cover, p1, p2, p3, p4, closing, back */
  pages: THREE.CanvasTexture[];
  endpaper: THREE.CanvasTexture;
}

export interface BookTexturesState {
  textures: BookTextures | null;
  error: string | null;
}

/**
 * Mengembalikan tekstur untuk `mode` yang diminta. Saat mode berubah, tekstur
 * lama tetap dikembalikan sampai tekstur baru selesai dibuat (pemanggil bisa
 * memeriksa `textures.mode === mode`).
 */
export function useBookTextures(mode: RenderMode): BookTexturesState {
  const [state, setState] = useState<BookTexturesState>({ textures: null, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ textures: null, error: null });
    (async () => {
      let created: BookTextures | null = null;
      try {
        await ensureFonts();
        const images = await loadImages(collectPhotoSrcs(SCRAPBOOK, mode));
        if (cancelled) return;
        // Kualitas tekstur sengaja tetap seperti sebelum HD (1.1x) agar aman di GPU ponsel.
        const pages = SIDE_ORDER.map((_, i) => {
          const c = renderPageCanvas(i, images, mode);
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.needsUpdate = true;
          return t;
        });
        try {
          created = { mode, pages, endpaper: makeEndpaperTexture() };
        } catch (err) {
          pages.forEach((t) => t.dispose());
          throw err;
        }
        if (cancelled) {
          created.pages.forEach((t) => t.dispose());
          created.endpaper.dispose();
          return;
        }
        setState({ textures: created, error: null });
      } catch (err) {
        if (cancelled) return;
        console.error("[scrapbook] gagal menyiapkan halaman:", err);
        setState({ textures: null, error: "Halaman buku gagal dimuat." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode]);

  // Buang tekstur lama setelah tekstur pengganti terpasang (atau saat unmount).
  const current = state.textures;
  useEffect(() => {
    return () => {
      if (!current) return;
      current.pages.forEach((t) => t.dispose());
      current.endpaper.dispose();
    };
  }, [current]);

  return state;
}
