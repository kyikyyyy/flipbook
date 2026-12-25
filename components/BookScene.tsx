"use client";

import { Canvas } from "@react-three/fiber";
import { Component, useMemo, type ReactNode, type RefObject } from "react";
import { assetUrl } from "@/lib/asset";
import type { BookController } from "@/lib/bookController";
import type { BookTextures } from "@/lib/textures";
import type { RenderMode } from "@/lib/types";
import { BookRig, CameraRig, SmokeQuad, type OrbitState, type PanState } from "./Book";

/** Tangkap kegagalan WebGL agar sisa halaman tetap bisa dipakai lewat /preview. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err: unknown) {
    console.warn("[scrapbook] WebGL tidak tersedia:", err);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="scene-fallback" role="note">
          Buku 3D tidak tersedia di browser ini.{" "}
          <a href={assetUrl("/preview/")}>Buka tampilan halaman</a>
        </div>
      );
    }
    return this.props.children;
  }
}

interface BookSceneProps {
  controller: BookController;
  textures: BookTextures | null;
  mode: RenderMode;
  showBook: boolean;
  enterKey: number;
  warmthRef: RefObject<number>;
  inspect: boolean;
  orbitRef: RefObject<OrbitState>;
  zoomRef: RefObject<number>;
  panRef: RefObject<PanState>;
}

/**
 * Satu-satunya <Canvas> WebGL: latar asap (fullscreen quad) + buku 3D.
 * Selalu ter-mount supaya asap sudah hidup sejak intro.
 */
export default function BookScene({
  controller,
  textures,
  mode,
  showBook,
  enterKey,
  warmthRef,
  inspect,
  orbitRef,
  zoomRef,
  panRef,
}: BookSceneProps) {
  const ready = !!textures && textures.mode === mode;
  const dpr = useMemo<[number, number]>(() => {
    const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    return [1, coarse ? 1.5 : 2];
  }, []);
  return (
    <SceneBoundary>
      <div className="scene-layer" aria-hidden="true">
        <Canvas
          flat
          dpr={dpr}
          gl={{ antialias: true, alpha: false }}
          camera={{ fov: 30, near: 0.1, far: 80, position: [0, 0, 6] }}
        >
          <SmokeQuad warmthRef={warmthRef} />
          <CameraRig mode={mode} inspect={inspect} zoomRef={zoomRef} panRef={panRef} />
          {showBook && ready && textures ? (
            <BookRig
              controller={controller}
              textures={textures}
              mode={mode}
              enterKey={enterKey}
              inspect={inspect}
              orbitRef={orbitRef}
            />
          ) : null}
        </Canvas>
      </div>
    </SceneBoundary>
  );
}
