"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useGesture } from "@use-gesture/react";
import gsap from "gsap";
import { SCRAPBOOK } from "@/content/scrapbook";
import { assetUrl } from "@/lib/asset";
import { BookController } from "@/lib/bookController";
import { useBookTextures } from "@/lib/textures";
import { CAMERA_FIT, ORBIT_START, PH, PW, ZOOM_MAX, ZOOM_MIN, type OrbitState, type PanState } from "./Book";
import BookScene from "./BookScene";
import HalftoneTrail from "./HalftoneTrail";
import Intro, { type IntroStage } from "./Intro";

/** Jeda dari klik NEXT sampai intro mulai memudar (ms). */
const MORPH_TOTAL = 1500;
/** Lama intro memudar; setelah ini HUD muncul dan buku sudah di tempat. */
const LEAVE_TOTAL = 900;

/** Semua perangkat memakai buku 3D spread yang sama (ponsel & laptop). */
const MODE = "spread" as const;
const SPREAD_LABELS = ["FRONT COVER", "SPREAD 01 — SLOW MORNINGS", "SPREAD 02 — US, OUT THERE", "THE LETTER & BACK"];
const PREVIEW_HINT = "geser untuk memutar buku · ketuk untuk membuka";
const CLOSE_HINT = "ketuk atau geser untuk menutup buku";
const ZOOM_HINT = "geser untuk menggeser tampilan · ketuk untuk membalik halaman";

/** Lebar satu halaman di layar (px) — dipakai untuk mengubah drag menjadi progress. */
function pageWidthPx(zoom: number): number {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  const fit = CAMERA_FIT.spread;
  const visibleH = Math.max(fit.h, fit.w / aspect) / Math.max(ZOOM_MIN, zoom);
  return (PW / (visibleH * aspect)) * w;
}

const clampZoom = (z: number) => {
  const c = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  return Math.abs(c - 1) < 0.015 ? 1 : c;
};

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="M14.5 5 7.5 12l7 7" /> : <path d="M9.5 5l7 7-7 7" />}
    </svg>
  );
}

export default function Experience() {
  const [stage, setStage] = useState<IntroStage>("intro");
  const [enterKey, setEnterKey] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [inspect, setInspect] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);

  const controller = useMemo(() => new BookController(), []);
  const { textures, error: textureError } = useBookTextures(MODE);
  const ready = !!textures && textures.mode === MODE;
  const mainRef = useRef<HTMLElement>(null);

  const warmthRef = useRef(0);
  const orbitRef = useRef<OrbitState>({ ...ORBIT_START });
  const zoomRef = useRef(1);
  const panRef = useRef<PanState>({ x: 0, y: 0 });
  const pinchBaseRef = useRef(1);
  const inspectRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stageRef = useRef<IntroStage>("intro");
  const readyRef = useRef(false);
  readyRef.current = ready;
  const soundOnRef = useRef(false);
  const soundReqRef = useRef(0);
  const startedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const snap = useSyncExternalStore(controller.subscribe, controller.getSnapshot, () => "spread:0:0");

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
      controller.destroy();
    };
  }, [controller]);

  // Pindahkan fokus dari tombol NEXT yang hilang ke wadah buku.
  useEffect(() => {
    if (stage === "book") mainRef.current?.focus({ preventScroll: true });
  }, [stage]);

  /* ------------------------------- audio ---------------------------------- */
  const applySound = useCallback((on: boolean, fade = 0.7) => {
    const audio = audioRef.current;
    if (on && !startedRef.current) return;
    const req = ++soundReqRef.current;
    soundOnRef.current = on;
    setSoundOn(on);
    if (!audio) return;
    gsap.killTweensOf(audio);
    if (on) {
      audio
        .play()
        .then(() => {
          if (soundReqRef.current !== req || !soundOnRef.current) return;
          gsap.to(audio, { volume: SCRAPBOOK.music.volume, duration: fade, ease: "power1.out" });
        })
        .catch((err) => {
          if (soundReqRef.current !== req) return;
          console.warn("[scrapbook] audio gagal diputar:", err);
          soundOnRef.current = false;
          setSoundOn(false);
        });
    } else {
      gsap.to(audio, {
        volume: 0,
        duration: 0.35,
        ease: "power1.in",
        onComplete: () => {
          audio.pause();
        },
      });
    }
  }, []);

  /* --------------------------- NEXT → morph → book ------------------------- */
  const moveStage = useCallback((s: IntroStage) => {
    stageRef.current = s;
    setStage(s);
  }, []);

  const start = useCallback(() => {
    if (stageRef.current !== "intro") return;
    startedRef.current = true;
    moveStage("morph");
    warmthRef.current = 1;
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0;
      try {
        audio.currentTime = 0;
      } catch {
        /* abaikan */
      }
    }
    applySound(true, 2.4);

    timersRef.current.push(
      window.setTimeout(() => {
        moveStage("leaving");
        setEnterKey((k) => k + 1);
        timersRef.current.push(
          window.setTimeout(() => {
            moveStage("book");
          }, LEAVE_TOTAL),
        );
      }, MORPH_TOTAL),
    );
  }, [applySound, moveStage]);

  /* -------------------- pratinjau buku tertutup → buka --------------------- */
  const endInspect = useCallback(() => {
    if (!inspectRef.current) return;
    inspectRef.current = false;
    setInspect(false);
  }, []);

  const enterInspect = useCallback(() => {
    inspectRef.current = true;
    orbitRef.current = { ...ORBIT_START };
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomLevel(1);
    setInspect(true);
  }, []);

  const resetView = useCallback(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomLevel(1);
  }, []);

  const openBook = useCallback(() => {
    if (stageRef.current !== "book" || !inspectRef.current) return;
    endInspect();
    controller.go(1);
  }, [controller, endInspect]);

  /** Balik lagi ke pratinjau buku tertutup (seperti sebelum dibuka). */
  const closeBook = useCallback(() => {
    if (stageRef.current !== "book" || inspectRef.current || controller.busy || controller.dragging) return;
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomLevel(1);
    controller.goTo(0, enterInspect, 0.45);
  }, [controller, enterInspect]);

  const goView = useCallback(
    (dir: 1 | -1) => {
      if (stageRef.current !== "book") return;
      if (inspectRef.current) {
        if (dir > 0) openBook();
        return;
      }
      if (dir < 0 && controller.view === 1) {
        // Mundur dari spread pertama = menutup cover, kembali ke pratinjau.
        closeBook();
        return;
      }
      if (dir > 0 && controller.view >= controller.maxView) {
        closeBook();
        return;
      }
      controller.go(dir);
    },
    [controller, openBook, closeBook],
  );

  const jumpTo = useCallback(
    (target: number) => {
      if (stageRef.current !== "book") return;
      if (inspectRef.current) {
        if (target <= 0) return;
        endInspect();
        controller.goTo(target);
        return;
      }
      if (target === 0) {
        closeBook();
        return;
      }
      controller.goTo(target);
    },
    [controller, closeBook, endInspect],
  );

  /* ------------------------------ keyboard -------------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stageRef.current !== "book" || !readyRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const onControl = !!target?.closest("button, a, input, textarea, select, [contenteditable='true'], [role='button']");
      if (e.key === " " && onControl) return;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          e.preventDefault();
          goView(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          e.preventDefault();
          goView(-1);
          break;
        case "Home":
          jumpTo(0);
          break;
        case "End":
          jumpTo(controller.maxView);
          break;
        case "m":
        case "M":
          applySound(!soundOnRef.current);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [applySound, controller, goView, jumpTo, ready]);

  /* -------------------------- drag / pinch / zoom -------------------------- */
  const movedRef = useRef(false);
  const blockedRef = useRef(false);
  const panningRef = useRef(false);
  const bind = useGesture(
    {
      onDrag: ({
        first,
        last,
        movement: [mx, my],
        delta: [ddx, ddy],
        velocity: [vx],
        direction: [dirX],
        touches,
        pinching,
      }) => {
        if (stageRef.current !== "book") return;
        if (first) blockedRef.current = false;
        // Dua jari = cubit untuk zoom; jangan dianggap drag halaman / rotasi.
        if (pinching || touches > 1) {
          blockedRef.current = true;
          if (controller.dragging) controller.dragCancel();
          movedRef.current = true;
          return;
        }
        if (blockedRef.current) return;
        if (inspectRef.current) {
          if (first) movedRef.current = false;
          if (Math.abs(mx) + Math.abs(my) > 3) movedRef.current = true;
          if (movedRef.current) {
            const o = orbitRef.current;
            o.yaw += (ddx || 0) * 0.009;
            o.pitch = Math.max(-1.1, Math.min(1.1, o.pitch + (ddy || 0) * 0.007));
          }
          if (last && !movedRef.current) openBook();
          return;
        }
        if (first) {
          movedRef.current = false;
          // Saat zoom != 1x, drag menggeser pandangan (pan) agar buku bebas dijelajahi.
          panningRef.current = Math.abs(zoomRef.current - 1) > 0.02;
          if (!panningRef.current) controller.dragBegin();
        }
        if (Math.abs(mx) + Math.abs(my) > 3) movedRef.current = true;
        if (panningRef.current) {
          if (movedRef.current) {
            const w = Math.max(1, window.innerWidth);
            const h = Math.max(1, window.innerHeight);
            const aspect = w / h;
            const fit = CAMERA_FIT.spread;
            const zoom = zoomRef.current;
            const visibleH = Math.max(fit.h / zoom, fit.w / zoom / aspect);
            const visibleW = visibleH * aspect;
            const pan = panRef.current;
            pan.x -= (ddx || 0) * (visibleW / w);
            pan.y += (ddy || 0) * (visibleH / h);
          }
          if (last && !movedRef.current) {
            if (controller.view >= controller.maxView) closeBook();
            else controller.go(1);
          }
          return;
        }
        if (controller.dragging) {
          controller.dragMove(mx, pageWidthPx(zoomRef.current) * 0.8);
        }
        if (!last) return;
        if (controller.dragging) {
          if (!movedRef.current) {
            // tap / klik singkat → halaman berikutnya (atau tutup di cover belakang)
            controller.dragCancel();
            if (controller.view >= controller.maxView) closeBook();
            else controller.go(1);
          } else {
            const signedVx = (vx || 0) * (dirX || (mx < 0 ? -1 : 1));
            controller.dragEnd(signedVx, () => {
              if (controller.view === 0 && !inspectRef.current) enterInspect();
            });
          }
        } else if (movedRef.current && mx < -20 && controller.view >= controller.maxView) {
          // Geser ke kiri di cover belakang → kembali ke pratinjau buku tertutup.
          closeBook();
        }
      },
      onPinch: ({ first, movement: [scale] }) => {
        blockedRef.current = true;
        if (stageRef.current !== "book" || inspectRef.current) return;
        if (controller.dragging) controller.dragCancel();
        if (first) pinchBaseRef.current = zoomRef.current;
        const next = clampZoom(pinchBaseRef.current * (scale || 1));
        zoomRef.current = next;
        setZoomLevel(next);
      },
      onWheel: ({ delta: [, dy] }) => {
        if (stageRef.current !== "book" || inspectRef.current) return;
        const next = clampZoom(zoomRef.current * Math.exp(-dy * 0.0015));
        zoomRef.current = next;
        setZoomLevel(next);
      },
    },
    {
      drag: { pointer: { touch: true }, filterTaps: false },
      pinch: { pointer: { touch: true }, pinchOnWheel: false },
      // `touch-action: none` pada .gesture-layer + .experience overflow hidden
      // sudah mencegah scroll; jangan panggil preventDefault di listener passive.
    },
  );

  /* --------------------------------- render -------------------------------- */
  const view = controller.view;
  const busy = controller.busy;
  const maxView = controller.maxView;
  const atEnd = !inspect && view >= maxView;
  const showBook = (stage === "leaving" || stage === "book") && ready;
  const showHud = stage === "book" && ready;
  const closing = busy && !inspect && view === 0;
  const zoomed = Math.abs(zoomLevel - 1) > 0.02;
  const hint =
    showHud && inspect
      ? PREVIEW_HINT
      : zoomed
        ? ZOOM_HINT
        : atEnd || closing
          ? CLOSE_HINT
          : SCRAPBOOK.intro.hintSpread;
  const label = SPREAD_LABELS[view] ?? "";
  const dots = Array.from({ length: maxView + 1 }, (_, i) => i);

  return (
    <main
      ref={mainRef}
      className="experience"
      data-stage={stage}
      data-mode={MODE}
      data-snap={snap}
      tabIndex={-1}
    >
      <BookScene
        controller={controller}
        textures={textures}
        mode={MODE}
        showBook={showBook}
        enterKey={enterKey}
        warmthRef={warmthRef}
        inspect={inspect}
        orbitRef={orbitRef}
        zoomRef={zoomRef}
        panRef={panRef}
      />
      <HalftoneTrail />

      {showBook && <div {...bind()} className="gesture-layer" aria-hidden="true" />}

      {/* ------------------------------- HUD ------------------------------- */}
      <header className={`hud hud-top ${showHud ? "is-on" : ""}`}>
        <div className="hud-brand">
          <span className="hud-brand-dot" aria-hidden="true" />
          <span>{SCRAPBOOK.intro.bookBrand}</span>
          <span className="hud-brand-sep" aria-hidden="true">
            /
          </span>
          <span className="hud-brand-sub">2009 — 2027</span>
        </div>
        <button
          type="button"
          className={`sound-btn ${soundOn ? "is-on" : ""}`}
          onClick={() => {
            if (showHud) applySound(!soundOnRef.current);
          }}
          disabled={!showHud}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Matikan musik" : "Nyalakan musik"}
          tabIndex={showHud ? 0 : -1}
        >
          <span className="sound-bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="sound-label">{soundOn ? "SOUND ON" : "SOUND OFF"}</span>
        </button>
      </header>

      <button
        type="button"
        className={`nav-side nav-prev ${showHud ? "is-on" : ""}`}
        onClick={() => goView(-1)}
        disabled={!showHud || view <= 0 || busy}
        aria-label="Halaman sebelumnya"
        tabIndex={showHud ? 0 : -1}
      >
        <Chevron dir="left" />
      </button>
      <button
        type="button"
        className={`nav-side nav-next ${showHud ? "is-on" : ""}`}
        onClick={() => goView(1)}
        disabled={!showHud || busy}
        aria-label={inspect ? "Buka buku" : atEnd ? "Tutup buku" : "Halaman berikutnya"}
        tabIndex={showHud ? 0 : -1}
      >
        <Chevron dir="right" />
      </button>

      <footer className={`hud hud-bottom ${showHud ? "is-on" : ""}`}>
        <div className="hud-left">
          <div className="hud-label">
            <span className="hud-label-index">{String(Math.min(view + 1, 18)).padStart(2, "0")}</span>
            <span className="hud-label-text">{label}</span>
          </div>
          <button
            type="button"
            className="hud-mnav hud-mnav-prev"
            onClick={() => goView(-1)}
            disabled={!showHud || view <= 0 || busy}
            aria-label="Halaman sebelumnya"
            tabIndex={showHud ? 0 : -1}
          >
            <Chevron dir="left" />
          </button>
        </div>

        <div className="hud-center">
          <div className="hud-dots" role="group" aria-label="Posisi halaman">
            {dots.map((i) => (
              <button
                key={i}
                type="button"
                className={`hud-dot ${i === view ? "is-active" : ""}`}
                onClick={() => jumpTo(i)}
                disabled={!showHud || busy}
                aria-label={SPREAD_LABELS[i] ? `Ke ${SPREAD_LABELS[i]}` : `Ke tampilan ${i + 1} dari ${dots.length}`}
                aria-current={i === view}
                tabIndex={showHud ? 0 : -1}
              />
            ))}
          </div>
          <p className="hud-hint">{hint}</p>
          {showHud && zoomed && (
            <button
              type="button"
              className="zoom-reset"
              onClick={resetView}
              aria-label={`Reset zoom dan posisi buku, zoom saat ini ${zoomLevel.toFixed(1)} kali`}
            >
              {zoomLevel.toFixed(1)}× · Reset
            </button>
          )}
        </div>

        <div className="hud-right">
          <span className="hud-date">20 · 01 · 2027</span>
          <button
            type="button"
            className="hud-mnav hud-mnav-next"
            onClick={() => goView(1)}
            disabled={!showHud || busy}
            aria-label={inspect ? "Buka buku" : atEnd ? "Tutup buku" : "Halaman berikutnya"}
            tabIndex={showHud ? 0 : -1}
          >
            <Chevron dir="right" />
          </button>
        </div>
      </footer>

      {stage === "book" && !ready && (
        <p className="scene-status" role={textureError ? "alert" : "status"}>
          {textureError ?? "Menyiapkan halaman…"}
        </p>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {showHud ? `${label} — tampilan ${view + 1} dari ${dots.length}` : ""}
      </p>

      {stage !== "book" && <Intro copy={SCRAPBOOK.intro} stage={stage} onNext={start} />}

      <audio ref={audioRef} src={assetUrl(SCRAPBOOK.music.src)} loop preload="auto" />
    </main>
  );
}
