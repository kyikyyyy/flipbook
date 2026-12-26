/**
 * Canvas 2D scrapbook page renderer.
 * Runs in the browser (3D textures + /preview route). All layouts are
 * data-driven from content/scrapbook.ts.
 *
 * Palette: sky-blue paper, deep navy ink, cerulean covers, sky + azure accents.
 * The legacy color keys in content/scrapbook.ts map onto the sky-blue palette.
 * Type: Fraunces (display), Kalam (handwriting), Plus Jakarta Sans (labels).
 */
import {
  PAGE_H,
  PAGE_W,
  SIDE_ORDER,
  type ColorKey,
  type DoodleEl,
  type FontKey,
  type NoteEl,
  type PageId,
  type PaperKey,
  type PhotoEl,
  type RenderMode,
  type ScrapbookContent,
  type ScrapElement,
  type StampEl,
  type StickerEl,
  type TapeColorKey,
  type TapeEl,
  type TapePattern,
  type TapePlacement,
  type TextEl,
} from "./types";

const TAU = Math.PI * 2;
const rad = (deg: number) => (deg * Math.PI) / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ */
/*  Palette & fonts                                                    */
/* ------------------------------------------------------------------ */

export const FONT_FAMILIES: Record<FontKey, string> = {
  display: "Fraunces Variable",
  hand: "Kalam",
  mono: "Plus Jakarta Sans Variable",
};

const FONT_FALLBACK: Record<FontKey, string> = {
  display: "Georgia, 'Times New Roman', serif",
  hand: "'Segoe Print', 'Comic Sans MS', cursive",
  mono: "'Segoe UI', system-ui, sans-serif",
};

const DEFAULT_WEIGHT: Record<FontKey, number> = {
  display: 600,
  hand: 400,
  mono: 400,
};

const DEFAULT_LINE_HEIGHT: Record<FontKey, number> = {
  display: 0.98,
  hand: 1.08,
  mono: 1.45,
};

const COLORS: Record<ColorKey, string> = {
  ink: "#16324a",
  cream: "#eaf6ff",
  paper: "#f3faff",
  white: "#fbfdff",
  vermilion: "#1c7fb8",
  gold: "#8ad8ff",
  rose: "#9dc6ea",
  blush: "#d9edfc",
  sage: "#9dd8dc",
  kraft: "#bfdcf2",
  brown: "#3f6f96",
  rust: "#1d6fa6",
  oxblood: "#1a4d78",
};

function color(key: ColorKey | string | undefined, fallback: string): string {
  if (!key) return fallback;
  return COLORS[key as ColorKey] ?? key;
}

const TAPE_COLORS: Record<TapeColorKey, { bg: string; ink: string }> = {
  gold: { bg: "#9ddcf8", ink: "#2a86bd" },
  vermilion: { bg: "#6fc4ee", ink: "#17689b" },
  rose: { bg: "#b7d8f3", ink: "#4b86b5" },
  sage: { bg: "#a8e0e0", ink: "#3a8488" },
  cream: { bg: "#e4f3ff", ink: "#6aa2c9" },
  kraft: { bg: "#c4e0f6", ink: "#477ea8" },
};

const NOTE_BG: Record<string, string> = {
  butter: "#e1f3ff",
  white: "#fbfdff",
  blush: "#dbeefc",
  kraft: "#c5e1f5",
  sage: "#d7f0f0",
  rose: "#d5e8fa",
};

interface PaperStyle {
  base: string;
  pattern?: "dots" | "grid" | "lines";
  dark?: boolean;
}

const PAPERS: Record<PaperKey, PaperStyle> = {
  ivory: { base: "#f1f9ff" },
  "ivory-grid": { base: "#f1f9ff", pattern: "grid" },
  "ivory-dots": { base: "#ecf6fe", pattern: "dots" },
  lined: { base: "#f7fbff", pattern: "lines" },
  blush: { base: "#dceefc" },
  butter: { base: "#e4f4ff" },
  kraft: { base: "#c8e2f5" },
  paper: { base: "#f8fcff" },
  oxblood: { base: "#1a4d78", dark: true },
};

const INK = "#16324a";
const FRAME_PAPER = "#fbfdff";

/* ------------------------------------------------------------------ */
/*  Small utilities                                                    */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setFont(ctx: CanvasRenderingContext2D, font: FontKey, size: number, weight?: number, italic?: boolean) {
  const w = weight ?? DEFAULT_WEIGHT[font];
  ctx.font = `${italic ? "italic " : ""}${w} ${size}px "${FONT_FAMILIES[font]}", ${FONT_FALLBACK[font]}`;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, ls: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (typeof c.letterSpacing === "string") c.letterSpacing = `${ls}px`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    const words = para.trim().split(/\s+/);
    let cur = "";
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (!cur || ctx.measureText(next).width <= maxW) {
        cur = next;
      } else {
        out.push(cur);
        cur = word;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Draws an image with object-fit: cover and a focus point. */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focus?: [number, number],
) {
  if (img && (img as HTMLImageElement).complete !== false) {
    const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLImageElement).width || w;
    const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLImageElement).height || h;
    if (iw > 0 && ih > 0) {
      const scale = Math.max(w / iw, h / ih);
      const sw = w / scale;
      const sh = h / scale;
      const fx = focus?.[0] ?? 0.5;
      const fy = focus?.[1] ?? 0.5;
      const sx = clamp((iw - sw) * fx, 0, Math.max(0, iw - sw));
      const sy = clamp((ih - sh) * fy, 0, Math.max(0, ih - sh));
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      return;
    }
  }
  // Fallback while a photo is missing: cool sky gradient postcard.
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "#cfe9fb");
  g.addColorStop(0.55, "#7bbde8");
  g.addColorStop(1, "#3f77a6");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.fillStyle = "#eaf7ff";
  ctx.beginPath();
  ctx.arc(x + w * 0.68, y + h * 0.34, Math.min(w, h) * 0.13, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#2f648f";
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.82);
  ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.55, x + w * 0.55, y + h * 0.78);
  ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.62, x + w, y + h * 0.8);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

/* ------------------------------------------------------------------ */
/*  Paper backgrounds                                                  */
/* ------------------------------------------------------------------ */

function drawPaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  paperKey: PaperKey,
  sideIndex: number,
) {
  const style = PAPERS[paperKey] ?? PAPERS.ivory;
  const dark = !!style.dark;
  const rnd = mulberry32(1000 + sideIndex * 97);

  ctx.fillStyle = style.base;
  ctx.fillRect(0, 0, W, H);

  if (dark) {
    // Cloth cover: cool skylight from the top, deeper towards the bottom.
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(180,225,255,0.16)");
    g.addColorStop(0.45, "rgba(160,215,255,0.04)");
    g.addColorStop(1, "rgba(4,20,38,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.32, H * 0.2, 0, W * 0.32, H * 0.2, W * 0.95);
    rg.addColorStop(0, "rgba(160,220,255,0.12)");
    rg.addColorStop(0.6, "rgba(160,220,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Soft daylight from the upper left, cool shadow in the lower right.
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(0.5, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(66,120,160,0.08)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const cx = rnd() * W;
      const cy = rnd() * H;
      const rr = (0.3 + rnd() * 0.35) * W;
      const b = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      b.addColorStop(0, i % 2 ? "rgba(90,140,180,0.03)" : "rgba(255,255,255,0.14)");
      b.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = b;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Printed patterns.
  if (style.pattern === "dots") {
    ctx.fillStyle = dark ? "rgba(234,246,255,0.09)" : "rgba(46,88,122,0.10)";
    for (let gy = 24; gy < H; gy += 40) {
      for (let gx = 24; gx < W; gx += 40) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.8, 0, TAU);
        ctx.fill();
      }
    }
  } else if (style.pattern === "grid") {
    ctx.strokeStyle = dark ? "rgba(234,246,255,0.06)" : "rgba(46,88,122,0.06)";
    ctx.lineWidth = 1.2;
    for (let gx = 26; gx < W; gx += 54) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 26; gy < H; gy += 54) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
  } else if (style.pattern === "lines") {
    ctx.strokeStyle = "rgba(96,120,146,0.16)";
    ctx.lineWidth = 1.4;
    for (let gy = 104; gy < H - 60; gy += 56) {
      ctx.beginPath();
      ctx.moveTo(64, gy);
      ctx.lineTo(W - 64, gy);
      ctx.stroke();
    }
  }

  // Paper grain: quiet specks + a few fibres.
  ctx.save();
  for (let i = 0; i < 950; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.5 + rnd() * 1.2;
    ctx.fillStyle = dark
      ? rnd() > 0.5
        ? `rgba(214,238,255,${0.02 + rnd() * 0.035})`
        : `rgba(0,0,0,${0.03 + rnd() * 0.05})`
      : rnd() > 0.45
        ? `rgba(255,255,255,${0.05 + rnd() * 0.08})`
        : `rgba(40,80,112,${0.018 + rnd() * 0.028})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + rnd() * 0.7), rnd() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 32; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 8 + rnd() * 18;
    const a = rnd() * TAU;
    ctx.strokeStyle = dark ? "rgba(214,238,255,0.035)" : "rgba(40,80,112,0.035)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(a) * len * 0.5 + rnd() * 3,
      y + Math.sin(a) * len * 0.5,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawPageFinish(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  sideIndex: number,
  mode: RenderMode,
  paperKey: PaperKey,
) {
  const dark = !!PAPERS[paperKey]?.dark;
  const ink = dark ? "6,24,42" : "40,80,112";

  const edge = (x0: number, y0: number, x1: number, y1: number, dx: number, dy: number, w: number, h: number, a: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${ink},${a})`);
    g.addColorStop(1, `rgba(${ink},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(dx, dy, w, h);
  };

  if (mode === "spread") {
    if (sideIndex % 2 === 1) {
      // Left page of a spread: gutter on the right.
      edge(W, 0, W - 140, 0, W - 140, 0, 140, H, 0.15);
      edge(W, 0, W - 24, 0, W - 24, 0, 24, H, 0.17);
    } else {
      // Right page of a spread (or closed cover): gutter on the left.
      edge(0, 0, 140, 0, 0, 0, 140, H, 0.16);
      edge(0, 0, 24, 0, 0, 0, 24, H, 0.18);
      if (sideIndex === 0 || sideIndex === 6) {
        // Cloth cover hinge line.
        ctx.fillStyle = "rgba(0,0,0,0.26)";
        ctx.fillRect(30, 0, 3, H);
        ctx.fillStyle = "rgba(210,236,255,0.10)";
        ctx.fillRect(33, 0, 2, H);
        ctx.fillStyle = "rgba(0,0,0,0.14)";
        ctx.fillRect(66, 0, 2, H);
      }
    }
  } else {
    // Single page: gentle edge shading on both sides.
    edge(0, 0, 56, 0, 0, 0, 56, H, 0.08);
    edge(W, 0, W - 56, 0, W - 56, 0, 56, H, 0.08);
  }

  // Top / bottom edge wear.
  edge(0, 0, 0, 40, 0, 0, W, 40, 0.05);
  edge(0, H, 0, H - 40, 0, H - 40, W, 40, 0.07);
}

/* ------------------------------------------------------------------ */
/*  Tape                                                               */
/* ------------------------------------------------------------------ */

function tapeBodyPath(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const hw = w / 2;
  const hh = h / 2;
  const z = Math.max(2.5, h * 0.14);
  ctx.beginPath();
  ctx.moveTo(-hw + z, -hh);
  ctx.lineTo(hw - z, -hh);
  ctx.lineTo(hw, -hh * 0.55);
  ctx.lineTo(hw - z * 1.2, 0);
  ctx.lineTo(hw, hh * 0.55);
  ctx.lineTo(hw - z, hh);
  ctx.lineTo(-hw + z, hh);
  ctx.lineTo(-hw, hh * 0.55);
  ctx.lineTo(-hw + z * 1.2, 0);
  ctx.lineTo(-hw, -hh * 0.55);
  ctx.closePath();
}

function drawTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rotDeg: number,
  colorKey: TapeColorKey = "gold",
  pattern: TapePattern = "solid",
  opacity = 0.92,
) {
  const tc = TAPE_COLORS[colorKey] ?? TAPE_COLORS.gold;
  const hw = w / 2;
  const hh = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad(rotDeg));
  ctx.globalAlpha *= opacity;

  ctx.save();
  ctx.shadowColor = "rgba(20,60,95,0.18)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  tapeBodyPath(ctx, w, h);
  ctx.fillStyle = tc.bg;
  ctx.fill();
  ctx.restore();

  if (pattern !== "solid") {
    ctx.save();
    tapeBodyPath(ctx, w, h);
    ctx.clip();
    ctx.globalAlpha *= 0.42;
    ctx.strokeStyle = tc.ink;
    ctx.fillStyle = tc.ink;
    if (pattern === "stripes") {
      ctx.lineWidth = h * 0.19;
      for (let x = -hw - h; x < hw + h; x += h * 0.66) {
        ctx.beginPath();
        ctx.moveTo(x, -hh - 4);
        ctx.lineTo(x + h * 1.1, hh + 4);
        ctx.stroke();
      }
    } else if (pattern === "dots") {
      for (let y = -hh + 9; y < hh; y += 14) {
        for (let x = -hw + ((Math.round(y / 14) % 2) * 7); x < hw; x += 14) {
          ctx.beginPath();
          ctx.arc(x, y, 2.3, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Subtle paper sheen.
  ctx.save();
  tapeBodyPath(ctx, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, -hh, 0, hh);
  g.addColorStop(0, "rgba(255,255,255,0.22)");
  g.addColorStop(0.45, "rgba(255,255,255,0.02)");
  g.addColorStop(1, "rgba(0,0,0,0.06)");
  ctx.fillStyle = g;
  ctx.fillRect(-hw, -hh, w, h);
  ctx.restore();

  ctx.restore();
}

function drawTapeForPlacement(
  ctx: CanvasRenderingContext2D,
  placement: TapePlacement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  colorKey: TapeColorKey = "gold",
  pattern: TapePattern = "solid",
  units = 1,
) {
  if (!placement || placement === "none") return;
  const len = clamp(w * 0.36, 98, 140) * units;
  const th = 34 * units;
  switch (placement) {
    case "top":
      drawTape(ctx, x + w / 2, y + 2 * units, len, th, -4, colorKey, pattern);
      break;
    case "top-left":
      drawTape(ctx, x + 32 * units, y + 9 * units, len * 0.92, th * 0.95, -34, colorKey, pattern);
      break;
    case "top-right":
      drawTape(ctx, x + w - 32 * units, y + 9 * units, len * 0.92, th * 0.95, 34, colorKey, pattern);
      break;
    case "corners":
      drawTape(ctx, x + 32 * units, y + 9 * units, len * 0.92, th * 0.95, -34, colorKey, pattern);
      drawTape(ctx, x + w - 32 * units, y + 9 * units, len * 0.92, th * 0.95, 34, colorKey, pattern);
      break;
    case "bottom":
      drawTape(ctx, x + w / 2, y + h - 2 * units, len, th, 3, colorKey, pattern);
      break;
  }
}

/* ------------------------------------------------------------------ */
/*  Photos                                                             */
/* ------------------------------------------------------------------ */

const CAPTION_BAND = 66;

function drawPhotoCaption(
  ctx: CanvasRenderingContext2D,
  caption: string,
  x: number,
  y: number,
  w: number,
  areaH: number,
  colorKey?: string,
) {
  let size = 43;
  setFont(ctx, "hand", size, 600);
  setLetterSpacing(ctx, 0);
  const tw = ctx.measureText(caption).width;
  if (tw > w) {
    size = Math.max(24, (size * w) / tw);
    setFont(ctx, "hand", size, 600);
  }
  ctx.fillStyle = color(colorKey, INK);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(caption, x + w / 2, y + areaH / 2 - 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  el: PhotoEl,
  img: HTMLImageElement | null,
  offsetX: number,
) {
  const x = el.x - offsetX;
  const y = el.y;
  const w = el.w;
  const h = el.h;
  const frame = el.frame ?? "polaroid";
  const caption = el.caption;
  const border = el.border ?? 16;
  const captionH = caption ? CAPTION_BAND : frame === "polaroid" ? 40 : 0;

  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.translate(-cx, -cy);

  // Paper backing with a soft cool shadow.
  ctx.save();
  ctx.shadowColor = "rgba(24,66,102,0.24)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 13;
  ctx.fillStyle = FRAME_PAPER;
  fillRoundRect(ctx, x, y, w, h, el.radius ?? 3);
  ctx.fill();
  ctx.restore();

  const ix = x + border;
  const iy = y + border;
  const iw = w - border * 2;
  const ih = h - border * 2 - captionH;

  ctx.save();
  fillRoundRect(ctx, ix, iy, iw, ih, 1.5);
  ctx.clip();
  drawImageCover(ctx, img, ix, iy, iw, ih, el.focus);
  // Cool print grading: gentle highlight + corner falloff.
  const g = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  g.addColorStop(0, "rgba(225,242,255,0.10)");
  g.addColorStop(0.4, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(8,32,54,0.10)");
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.restore();

  ctx.strokeStyle = "rgba(23,50,77,0.10)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(ix + 0.6, iy + 0.6, iw - 1.2, ih - 1.2);

  if (caption) drawPhotoCaption(ctx, caption, ix, iy + ih, iw, captionH, el.captionColor);

  drawTapeForPlacement(ctx, el.tape, x, y, w, h, el.tapeColor ?? "gold", el.tapePattern ?? "solid");
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Text                                                               */
/* ------------------------------------------------------------------ */

function drawText(ctx: CanvasRenderingContext2D, el: TextEl, offsetX: number) {
  const font = el.font ?? "hand";
  let size = el.size ?? 46;
  const text = el.text;
  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;
  setFont(ctx, font, size, el.weight, el.italic);
  setLetterSpacing(ctx, el.letterSpacing ?? 0);

  const lines = el.w ? wrapLines(ctx, text, el.w) : text.split("\n");
  let widths = lines.map((l) => ctx.measureText(l).width);
  let maxW = Math.max(1, ...widths);
  const x = el.x - offsetX;
  const y = el.y;
  const align = el.align ?? "left";
  // Teks satu baris tanpa `w` tidak dibungkus; kecilkan hurufnya agar tidak keluar halaman.
  if (!el.w && align !== "center" && x + maxW > PAGE_W - 48) {
    size = Math.max(18, (size * (PAGE_W - 48 - x)) / maxW);
    setFont(ctx, font, size, el.weight, el.italic);
    widths = lines.map((l) => ctx.measureText(l).width);
    maxW = Math.max(1, ...widths);
  }
  const boxW = el.w ?? maxW;
  const lineH = size * (el.lineHeight ?? DEFAULT_LINE_HEIGHT[font]);
  const boxH = lineH * lines.length;

  ctx.translate(x + boxW / 2, y + boxH / 2);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.translate(-(x + boxW / 2), -(y + boxH / 2));

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = color(el.color, INK);

  lines.forEach((line, i) => {
    if (!line) return;
    const lw = widths[i];
    const lx = align === "center" ? x + (boxW - lw) / 2 : align === "right" ? x + boxW - lw : x;
    const ly = y + i * lineH;
    ctx.fillText(line, lx, ly);
  });

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Notes                                                              */
/* ------------------------------------------------------------------ */

function noteBodyPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, torn?: string) {
  if (!torn || torn === "none") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    return;
  }
  const rnd = mulberry32(Math.round(x * 7 + y * 13 + w));
  const amp = 11;
  const step = 30;
  ctx.beginPath();
  if (torn === "bottom") {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - 6);
    for (let px = x + w; px > x; px -= step) {
      ctx.lineTo(Math.max(px - step, x), y + h - 6 + (rnd() - 0.25) * amp);
    }
    ctx.lineTo(x, y);
    ctx.closePath();
  } else {
    ctx.moveTo(x, y + 6);
    for (let px = x; px < x + w; px += step) {
      ctx.lineTo(Math.min(px + step, x + w), y + 6 + (rnd() - 0.25) * amp);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }
}

function drawNote(ctx: CanvasRenderingContext2D, el: NoteEl, offsetX: number) {
  const x = el.x - offsetX;
  const y = el.y;
  const w = el.w;
  const h = el.h;
  const bgKey = el.bg ?? "butter";
  const bg = NOTE_BG[bgKey] ?? bgKey;
  const font = el.font ?? "hand";
  const size = el.size ?? 44;
  const pad = el.padding ?? 42;

  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.translate(-cx, -cy);

  // Shadow + paper.
  ctx.save();
  ctx.shadowColor = "rgba(24,66,102,0.22)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = bg;
  noteBodyPath(ctx, x, y, w, h, el.torn);
  ctx.fill();
  ctx.restore();

  // Text layout (measured before clipping).
  setFont(ctx, font, size, el.weight, el.italic);
  setLetterSpacing(ctx, 0);
  const lines = wrapLines(ctx, el.text, w - pad * 2);
  const lineH = size * (el.lineHeight ?? (font === "hand" ? 1.1 : DEFAULT_LINE_HEIGHT[font]));
  const totalH = lines.length * lineH;
  const startY = el.valign === "middle" ? y + (h - totalH) / 2 : y + pad;
  const align = el.align ?? "left";

  // Paper grain, shading and ruled lines clipped to the note.
  ctx.save();
  noteBodyPath(ctx, x, y, w, h, el.torn);
  ctx.clip();
  const rnd = mulberry32(Math.round(x * 11 + y * 3 + w + h));
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.06 + rnd() * 0.08})` : `rgba(34,74,106,${0.02 + rnd() * 0.03})`;
    ctx.beginPath();
    ctx.ellipse(x + rnd() * w, y + rnd() * h, 0.7 + rnd() * 1.3, 0.5 + rnd() * 1.0, rnd() * 3, 0, TAU);
    ctx.fill();
  }
  const topLight = ctx.createLinearGradient(0, y, 0, y + 46);
  topLight.addColorStop(0, "rgba(255,255,255,0.16)");
  topLight.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = topLight;
  ctx.fillRect(x, y, w, 46);
  const shade = ctx.createLinearGradient(0, y + h - 60, 0, y + h);
  shade.addColorStop(0, "rgba(24,64,96,0)");
  shade.addColorStop(1, "rgba(24,64,96,0.09)");
  ctx.fillStyle = shade;
  ctx.fillRect(x, y + h - 60, w, 60);

  if (el.lining === "lines") {
    ctx.strokeStyle = "rgba(70,130,175,0.24)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < lines.length; i++) {
      const ly = startY + i * lineH + size * 0.82;
      if (ly > y + h - pad * 0.3) break;
      ctx.beginPath();
      ctx.moveTo(x + pad - 10, ly);
      ctx.lineTo(x + w - pad + 10, ly);
      ctx.stroke();
    }
  }
  ctx.restore();

  setFont(ctx, font, size, el.weight, el.italic);
  ctx.fillStyle = color(el.color, INK);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  lines.forEach((line, i) => {
    if (!line) return;
    const lw = ctx.measureText(line).width;
    const lx = align === "center" ? x + (w - lw) / 2 : align === "right" ? x + w - pad - lw : x + pad;
    ctx.fillText(line, lx, startY + i * lineH);
  });

  const u = clamp(w / 460, 0.78, 1);
  drawTapeForPlacement(ctx, el.tape ?? "none", x, y, w, h, el.tapeColor ?? "gold", el.tapePattern ?? "solid", u);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Stickers                                                           */
/* ------------------------------------------------------------------ */

function starPath(ctx: CanvasRenderingContext2D, r: number, points = 5, inner = 0.48) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 === 0 ? r : r * inner;
    const px = Math.cos(ang) * rr;
    const py = Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function sparklePath(ctx: CanvasRenderingContext2D, r: number) {
  const c = 0.16 * r;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(c, -c, r, 0);
  ctx.quadraticCurveTo(c, c, 0, r);
  ctx.quadraticCurveTo(-c, c, -r, 0);
  ctx.quadraticCurveTo(-c, -c, 0, -r);
  ctx.closePath();
}

function heartPath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.92);
  ctx.bezierCurveTo(-r * 1.38, r * 0.02, -r * 0.9, -r * 0.98, 0, -r * 0.34);
  ctx.bezierCurveTo(r * 0.9, -r * 0.98, r * 1.38, r * 0.02, 0, r * 0.92);
  ctx.closePath();
}

function dieCut(ctx: CanvasRenderingContext2D, r: number, path: () => void, outline: boolean) {
  if (!outline) return;
  ctx.save();
  ctx.shadowColor = "rgba(24,60,92,0.22)";
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#fbfdff";
  ctx.strokeStyle = "#fbfdff";
  ctx.lineWidth = r * 0.22;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  path();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function daisyPath(ctx: CanvasRenderingContext2D, r: number) {
  const petals = 8;
  const petalR = r * 0.44;
  const petalW = r * 0.21;
  const dist = r * 0.5;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, petalR, petalW, a, 0, TAU);
    ctx.closePath();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, TAU);
  ctx.closePath();
}

function drawSticker(ctx: CanvasRenderingContext2D, el: StickerEl, offsetX: number) {
  const r = el.size / 2;
  const c1 = color(el.color, COLORS.gold);
  const c2 = color(el.color2, COLORS.vermilion);
  const outline = el.outline !== false;

  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;
  ctx.translate(el.x - offsetX, el.y);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  switch (el.kind) {
    case "sparkle": {
      const p = () => sparklePath(ctx, r * 0.96);
      dieCut(ctx, r, p, outline);
      p();
      ctx.fillStyle = c1;
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = r * 0.1;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, -r * 0.22, r * 0.06, r * 0.16, 0.6, 0, TAU);
      ctx.fill();
      break;
    }
    case "star": {
      const p = () => starPath(ctx, r * 0.96);
      dieCut(ctx, r, p, outline);
      p();
      ctx.fillStyle = c1;
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = r * 0.1;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.34)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.28, r * 0.12, r * 0.22, 0.5, 0, TAU);
      ctx.fill();
      break;
    }
    case "heart": {
      const p = () => heartPath(ctx, r * 0.95);
      dieCut(ctx, r, p, outline);
      p();
      ctx.fillStyle = c1;
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = r * 0.08;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = r * 0.09;
      ctx.beginPath();
      ctx.arc(-r * 0.38, -r * 0.32, r * 0.26, Math.PI * 1.05, Math.PI * 1.55);
      ctx.stroke();
      break;
    }
    case "daisy": {
      dieCut(ctx, r, () => daisyPath(ctx, r), outline);
      const petals = 8;
      const dist = r * 0.5;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * TAU;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.44, r * 0.21, a, 0, TAU);
        ctx.fillStyle = "#fbfdff";
        ctx.fill();
        ctx.strokeStyle = "rgba(23,50,77,0.10)";
        ctx.lineWidth = Math.max(1.4, r * 0.025);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, TAU);
      ctx.fillStyle = c1 === COLORS.gold ? COLORS.gold : c2;
      ctx.fill();
      ctx.strokeStyle = "rgba(23,50,77,0.12)";
      ctx.lineWidth = Math.max(1.4, r * 0.035);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.13, Math.sin(a) * r * 0.13, r * 0.035, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "badge18": {
      const p = () => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
      };
      dieCut(ctx, r, p, outline);
      p();
      ctx.fillStyle = c1;
      ctx.fill();
      ctx.strokeStyle = "rgba(23,50,77,0.12)";
      ctx.lineWidth = r * 0.04;
      ctx.stroke();
      ctx.strokeStyle = "#f5fbff";
      ctx.lineWidth = r * 0.055;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, TAU);
      ctx.stroke();
      setFont(ctx, "display", r * 0.84, 700);
      setLetterSpacing(ctx, 0);
      ctx.fillStyle = "#f5fbff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.text ?? "18", 0, r * 0.05);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      break;
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Doodles                                                            */
/* ------------------------------------------------------------------ */

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  tip: [number, number],
  from: [number, number],
  size: number,
  rnd: () => number,
) {
  const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  for (const side of [-1, 1]) {
    const a = ang + Math.PI + side * 0.52 + (rnd() - 0.5) * 0.12;
    ctx.beginPath();
    ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(tip[0] + Math.cos(a) * size, tip[1] + Math.sin(a) * size);
    ctx.stroke();
  }
}

function drawDoodle(ctx: CanvasRenderingContext2D, el: DoodleEl, offsetX: number) {
  const x = el.x - offsetX;
  const y = el.y;
  const w = el.w;
  const h = el.h ?? el.w * 0.4;
  const rnd = mulberry32(Math.round(x * 13 + y * 7 + w * 3 + 99));
  const stroke = el.stroke ?? 6;

  ctx.save();
  ctx.globalAlpha = el.opacity ?? 0.95;
  ctx.translate(x, y);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.strokeStyle = color(el.color, COLORS.vermilion);
  ctx.lineWidth = stroke;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const doublePass = (fn: () => void) => {
    fn();
    ctx.save();
    ctx.globalAlpha *= 0.45;
    ctx.lineWidth = stroke * 0.55;
    ctx.translate(1.5, 2);
    fn();
    ctx.restore();
  };

  switch (el.kind) {
    case "underline":
    case "underline-double": {
      doublePass(() => {
        const n = 6;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const px = t * w;
          const py = h * 0.34 + Math.sin(t * 7 + 0.4) * h * 0.1;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });
      if (el.kind === "underline-double") {
        ctx.beginPath();
        const n = 6;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const px = t * w * 0.94;
          const py = h * 0.74 + Math.sin(t * 8 + 1.3) * h * 0.08;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    }
    case "arrow-curve": {
      const p0: [number, number] = [w * 0.04, h * 0.25];
      const p1: [number, number] = [w * 0.3, -h * 0.2];
      const p2: [number, number] = [w * 0.68, h * 0.2];
      const p3: [number, number] = [w * 0.93, h * 0.74];
      const at = (t: number): [number, number] => {
        const u = 1 - t;
        return [
          u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        ];
      };
      doublePass(() => {
        const n = 28;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const [px, py] = at(i / n);
          const jx = px + (rnd() - 0.5) * 2.2;
          const jy = py + (rnd() - 0.5) * 2.2;
          if (i === 0) ctx.moveTo(jx, jy);
          else ctx.lineTo(jx, jy);
        }
        ctx.stroke();
      });
      drawArrowHead(ctx, p3, at(0.9), Math.min(w * 0.2, h * 0.6), rnd);
      break;
    }
    case "spiral": {
      const turns = 3.1;
      const n = 90;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = t * turns * TAU - Math.PI / 2;
        const rr = t * Math.min(w, h) * 0.48;
        const px = w / 2 + Math.cos(a) * rr * (w / Math.min(w, h));
        const py = h / 2 + Math.sin(a) * rr * (h / Math.min(w, h));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }
    case "heart": {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(Math.min(w, h) * 0.5, Math.min(w, h) * 0.5);
      ctx.lineWidth = stroke / (Math.min(w, h) * 0.5);
      heartPath(ctx, 0.92);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "asterisk": {
      const cxp = w / 2;
      const cyp = h / 2;
      const rr = Math.min(w, h) * 0.46;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + 0.2 + (rnd() - 0.5) * 0.12;
        ctx.beginPath();
        ctx.moveTo(cxp - Math.cos(a) * rr, cyp - Math.sin(a) * rr);
        ctx.quadraticCurveTo(
          cxp + (rnd() - 0.5) * 6,
          cyp + (rnd() - 0.5) * 6,
          cxp + Math.cos(a) * rr,
          cyp + Math.sin(a) * rr,
        );
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Rubber stamp                                                       */
/* ------------------------------------------------------------------ */

function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  radius: number,
  fontSize: number,
  side: "top" | "bottom",
) {
  if (!text) return;
  const chars = [...text.toUpperCase()];
  const maxArc = Math.PI * 1.18;
  const measure = (fs: number) => {
    setFont(ctx, "mono", fs, 700);
    setLetterSpacing(ctx, fs * 0.12);
    return chars.map((ch) => ctx.measureText(ch).width + fs * 0.12);
  };
  let widths = measure(fontSize);
  let total = widths.reduce((a, b) => a + b, 0);
  if (total / radius > maxArc) {
    fontSize = fontSize * (maxArc / (total / radius));
    widths = measure(fontSize);
    total = widths.reduce((a, b) => a + b, 0);
  }
  const dir = side === "top" ? 1 : -1;
  const center = side === "top" ? -Math.PI / 2 : Math.PI / 2;
  let angle = center - (dir * (total / radius)) / 2 + (dir * (total / radius) / chars.length) / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  chars.forEach((ch, i) => {
    if (ch.trim()) {
      const a = angle;
      ctx.save();
      ctx.translate(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.rotate(side === "top" ? a + Math.PI / 2 : a - Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    if (i < chars.length - 1) angle += (dir * ((widths[i] + widths[i + 1]) / 2)) / radius;
  });
  setLetterSpacing(ctx, 0);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

function drawStamp(ctx: CanvasRenderingContext2D, el: StampEl, offsetX: number) {
  const r = (el.size ?? 180) / 2;
  const col = color(el.color, COLORS.rust);
  ctx.save();
  ctx.globalAlpha = el.opacity ?? 0.86;
  ctx.translate(el.x - offsetX, el.y);
  ctx.rotate(rad(el.rotate ?? 0));
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineJoin = "round";

  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = r * 0.028;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.76, 0, TAU);
  ctx.stroke();

  drawArcText(ctx, el.top ?? "", r * 0.85, r * 0.15, "top");
  drawArcText(ctx, el.bottom ?? "", r * 0.85, r * 0.15, "bottom");

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * r * 0.85, 0);
    ctx.rotate(side * Math.PI * 0.5);
    starPath(ctx, r * 0.085);
    ctx.fill();
    ctx.restore();
  }

  const lines = el.main.split("\n");
  let fs = r * (lines.length > 1 ? 0.32 : 0.38);
  setFont(ctx, "display", fs, 700);
  setLetterSpacing(ctx, 0);
  const maxWidth = r * 1.24;
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
  if (widest > maxWidth) {
    fs = fs * (maxWidth / widest);
    setFont(ctx, "display", fs, 700);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lh = fs * 1.04;
  lines.forEach((line, i) => {
    ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lh + r * 0.01);
  });

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Element dispatch + public API                                      */
/* ------------------------------------------------------------------ */

type ResolvedElement = { el: ScrapElement; offsetX: number };

export function resolveElements(
  content: ScrapbookContent,
  sideId: PageId,
  mode: RenderMode,
): ResolvedElement[] {
  const sideIndex = SIDE_ORDER.indexOf(sideId);
  const page = content.pages[sideId];
  if (!page) return [];
  // Right-hand pages of a spread: p2 (index 2) and p4 (index 4).
  const isRightPage = sideIndex === 2 || sideIndex === 4;
  const out: ResolvedElement[] = [];
  for (const raw of page.elements) {
    if (raw.only && raw.only !== mode) continue;
    let el: ScrapElement = raw;
    // Elemen biasa memakai koordinat halaman lokal (0..1000). Hanya elemen
    // `span: true` yang memakai koordinat spread, sehingga salinannya di
    // halaman kanan harus digeser -1000 agar menyambung dengan halaman kiri.
    const offsetX = mode === "spread" && isRightPage && raw.span ? PAGE_W : 0;
    if (mode === "single") {
      const mob = (raw as { mobile?: unknown }).mobile;
      // Elemen span tanpa pengaturan mobile tidak punya tempat di halaman tunggal.
      if (mob === null || (mob === undefined && raw.span)) continue;
      if (mob && typeof mob === "object") {
        el = { ...raw, ...(mob as object), mobile: undefined } as ScrapElement;
      }
    } else {
      el = { ...raw, mobile: undefined } as ScrapElement;
    }
    out.push({ el, offsetX });
  }
  return out.sort((a, b) => (a.el.z ?? 0) - (b.el.z ?? 0));
}

export function drawElement(
  ctx: CanvasRenderingContext2D,
  el: ScrapElement,
  offsetX: number,
  images: Map<string, HTMLImageElement | null>,
) {
  switch (el.type) {
    case "photo":
      drawPhoto(ctx, el, images.get(el.src) ?? null, offsetX);
      break;
    case "text":
      drawText(ctx, el, offsetX);
      break;
    case "note":
      drawNote(ctx, el, offsetX);
      break;
    case "tape": {
      const h = (el as TapeEl).h ?? 36;
      ctx.save();
      ctx.globalAlpha = el.opacity ?? 1;
      drawTape(
        ctx,
        el.x - offsetX + el.w / 2,
        el.y + h / 2,
        el.w,
        h,
        el.rotate ?? 0,
        (el as TapeEl).color ?? "gold",
        (el as TapeEl).pattern ?? "solid",
      );
      ctx.restore();
      break;
    }
    case "sticker":
      drawSticker(ctx, el, offsetX);
      break;
    case "doodle":
      drawDoodle(ctx, el, offsetX);
      break;
    case "stamp":
      drawStamp(ctx, el, offsetX);
      break;
  }
}

function drawFolio(ctx: CanvasRenderingContext2D, folio: string, dark: boolean) {
  ctx.save();
  setFont(ctx, "display", 25, 700, true);
  setLetterSpacing(ctx, 0);
  ctx.fillStyle = dark ? "rgba(234,246,255,0.46)" : "rgba(23,50,77,0.36)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(folio, PAGE_W / 2, PAGE_H - 46);
  ctx.restore();
}

/** Logical canvas size for each mode (multiply by 1 for page units). */
export const TEXTURE_SIZE: Record<RenderMode, { w: number; h: number; scale: number }> = {
  spread: { w: 1100, h: 1571, scale: 1.1 },
  single: { w: 820, h: 1171, scale: 0.82 },
};

/** All photo URLs used by the given mode (for preloading). */
export function collectPhotoSrcs(content: ScrapbookContent, mode: RenderMode): string[] {
  const set = new Set<string>();
  (Object.keys(content.pages) as PageId[]).forEach((sideId) => {
    for (const { el } of resolveElements(content, sideId, mode)) {
      if (el.type === "photo") set.add(el.src);
    }
  });
  return [...set];
}

/** Render one side into a canvas (sized for the chosen mode). */
export function renderPageToCanvas(
  canvas: HTMLCanvasElement,
  sideIndex: number,
  content: ScrapbookContent,
  images: Map<string, HTMLImageElement | null>,
  mode: RenderMode,
) {
  const size = TEXTURE_SIZE[mode];
  if (canvas.width !== size.w) canvas.width = size.w;
  if (canvas.height !== size.h) canvas.height = size.h;
  // Kanvas software (CPU): kanvas GPU Chrome Android bisa dieviksi di tengah render
  // sehingga isi yang sudah digambar hilang dan tekstur hanya berisi sisa elemen terakhir.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size.w, size.h);
  ctx.setTransform(size.scale, 0, 0, size.scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const sideId = SIDE_ORDER[sideIndex];
  const page = content.pages[sideId];
  drawPaper(ctx, PAGE_W, PAGE_H, page.paper, sideIndex);
  for (const { el, offsetX } of resolveElements(content, sideId, mode)) {
    drawElement(ctx, el, offsetX, images);
  }
  drawPageFinish(ctx, PAGE_W, PAGE_H, sideIndex, mode, page.paper);
  if (page.folio) drawFolio(ctx, page.folio, !!PAPERS[page.paper]?.dark);
}
