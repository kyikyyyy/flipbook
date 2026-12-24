/**
 * BookController — satu sumber kebenaran untuk state buku.
 *
 * Dipakai bersama oleh:
 *  - overlay gesture DOM (drag, tap, keyboard) → memanggil go()/drag*()
 *  - scene 3D (R3F) → membaca progress[] tiap frame
 *  - HUD React → subscribe() untuk label halaman / status busy
 *
 * Mode "spread" (desktop): 4 lembar daun, 4 view (0..3).
 *   view 0 = cover tertutup
 *   view 1 = p1 | p2
 *   view 2 = p3 | p4
 *   view 3 = closing | back cover
 * Mode "single" (ponsel): 7 lembar, 7 view (0..6), satu halaman per swipe.
 */
import gsap from "gsap";
import type { RenderMode } from "./types";

export const LEAF_COUNT: Record<RenderMode, number> = { spread: 4, single: 7 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function viewToSides(view: number, mode: RenderMode): number[] {
  if (mode === "single") return [view];
  if (view <= 0) return [0];
  return [2 * view - 1, 2 * view];
}

export class BookController {
  /** progress[i] = 0 (daun di kanan) .. 1 (daun sudah dibalik ke kiri) */
  readonly progress: number[] = [0, 0, 0, 0, 0, 0, 0];
  view = 0;
  mode: RenderMode = "spread";
  /** true saat animasi otomatis berjalan atau saat drag aktif */
  busy = false;
  dragging = false;

  private listeners = new Set<() => void>();
  private animations: gsap.core.Animation[] = [];
  private dragLeaf = -1;
  private dragBase = 0;
  private dragDir: 1 | -1 = 1;

  get leafCount() {
    return LEAF_COUNT[this.mode];
  }

  get maxView() {
    return this.leafCount - 1;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = () => `${this.mode}:${this.view}:${this.busy ? 1 : 0}`;

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private killAnimations() {
    for (const a of this.animations) a.kill();
    this.animations = [];
  }

  private syncProgress() {
    const n = this.leafCount;
    for (let i = 0; i < this.progress.length; i++) {
      this.progress[i] = i < n ? (i < this.view ? 1 : 0) : 0;
    }
  }

  /** Panggil sekali saat mount, atau saat breakpoint berubah. */
  setMode(mode: RenderMode) {
    if (mode === this.mode) return;
    const prev = this.view;
    this.mode = mode;
    if (mode === "single") {
      this.view = prev === 0 ? 0 : clamp(2 * prev - 1, 0, 6);
    } else {
      this.view = clamp(Math.ceil(prev / 2), 0, 3);
    }
    this.killAnimations();
    this.dragging = false;
    this.busy = false;
    this.dragLeaf = -1;
    this.syncProgress();
    this.emit();
  }

  /** Balik halaman otomatis (klik / tombol / keyboard). */
  go(dir: 1 | -1) {
    if (this.busy || this.dragging) return;
    const target = clamp(this.view + dir, 0, this.maxView);
    if (target === this.view) return;
    const leaf = dir === 1 ? this.view : this.view - 1;
    this.view = target;
    this.animateLeaf(leaf, dir === 1 ? 1 : 0, false);
  }

  /** Lompat langsung ke view tertentu (mis. klik titik indikator, atau tutup buku ke view 0). */
  goTo(target: number, onComplete?: () => void, stepDuration = 0.95) {
    if (this.busy || this.dragging) return;
    target = clamp(Math.round(target), 0, this.maxView);
    if (target === this.view) {
      onComplete?.();
      return;
    }
    this.killAnimations();
    const from = this.view;
    const dir = target > from ? 1 : -1;
    this.view = target;
    this.busy = true;
    this.emit();
    const tl = gsap.timeline({
      onComplete: () => {
        this.busy = false;
        this.animations = [];
        this.emit();
        onComplete?.();
      },
    });
    for (let v = from; v !== target; v += dir) {
      const leaf = dir === 1 ? v : v - 1;
      tl.to(this.progress, { [leaf]: dir === 1 ? 1 : 0, duration: stepDuration, ease: "power2.inOut" }, ">");
    }
    this.animations.push(tl);
  }

  private animateLeaf(leaf: number, target: number, settle: boolean, onComplete?: () => void) {
    if (leaf < 0 || leaf >= this.leafCount) return;
    this.killAnimations();
    const from = this.progress[leaf];
    const dist = Math.abs(target - from);
    if (dist < 0.002) {
      this.progress[leaf] = target;
      this.dragging = false;
      this.busy = false;
      this.emit();
      onComplete?.();
      return;
    }
    this.busy = true;
    this.emit();
    const duration = settle ? clamp(0.55 + 1.15 * dist, 0.55, 1.7) : 1.75 * (0.5 + 0.5 * dist);
    const tween = gsap.to(this.progress, {
      [leaf]: target,
      duration,
      ease: "power2.inOut",
      onComplete: () => {
        this.progress[leaf] = target;
        this.busy = false;
        this.dragging = false;
        this.animations = [];
        this.emit();
        onComplete?.();
      },
    });
    this.animations.push(tween);
  }

  /* ----------------------------- Drag ----------------------------- */

  dragBegin() {
    if (this.busy || this.dragging) return;
    this.dragging = true;
    this.dragLeaf = -1;
  }

  /**
   * @param dxPx    perpindahan pointer horizontal sejak drag mulai (px)
   * @param pagePx  lebar satu halaman di layar (px) — drag sejauh ini = 1 halaman
   */
  dragMove(dxPx: number, pagePx: number) {
    if (!this.dragging) return;
    if (this.dragLeaf < 0) {
      if (Math.abs(dxPx) < 4) return;
      if (dxPx < 0) {
        // geser ke kiri = halaman berikutnya
        if (this.view >= this.maxView) {
          this.dragging = false;
          return;
        }
        this.dragLeaf = this.view;
        this.dragDir = 1;
      } else {
        if (this.view <= 0) {
          this.dragging = false;
          return;
        }
        this.dragLeaf = this.view - 1;
        this.dragDir = -1;
      }
      this.dragBase = this.progress[this.dragLeaf];
    }
    // Geser ke kiri (dx < 0) menambah progress; geser ke kanan menguranginya.
    // (Berlaku sama untuk daun yang sedang dibuka maupun ditutup.)
    const raw = this.dragBase - dxPx / Math.max(1, pagePx);
    // sedikit perlawanan di luar rentang 0..1
    const p = raw < 0 ? raw * 0.18 : raw > 1 ? 1 + (raw - 1) * 0.18 : raw;
    this.progress[this.dragLeaf] = clamp(p, 0, 1);
  }

  /** @param vxPxPerMs kecepatan pointer horizontal bertanda (px/ms) */
  dragEnd(vxPxPerMs: number, onComplete?: () => void) {
    if (!this.dragging) return;
    this.dragging = false;
    const leaf = this.dragLeaf;
    this.dragLeaf = -1;
    if (leaf < 0) return;
    const p = this.progress[leaf];
    const forward = this.dragDir === 1;
    let complete: boolean;
    if (forward) {
      complete = p > 0.5 || (p > 0.06 && vxPxPerMs < -0.55);
    } else {
      complete = p < 0.5 || (p < 0.94 && vxPxPerMs > 0.55);
    }
    const target = complete === forward ? 1 : 0;
    if (forward && complete) this.view += 1;
    if (!forward && complete) this.view -= 1;
    this.view = clamp(this.view, 0, this.maxView);
    this.animateLeaf(leaf, target, true, onComplete);
  }

  dragCancel() {
    if (!this.dragging) return;
    this.dragging = false;
    const leaf = this.dragLeaf;
    this.dragLeaf = -1;
    if (leaf < 0) return;
    const forward = this.dragDir === 1;
    this.animateLeaf(leaf, forward ? 0 : 1, true);
  }

  destroy() {
    this.killAnimations();
    this.listeners.clear();
  }
}

export const BOOK_LEAF_GAP = 0.012;
export const BOOK_LEAF_THICKNESS = 0.01;
