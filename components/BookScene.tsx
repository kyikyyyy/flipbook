"use client";

import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import type { BookController } from "@/lib/bookController";
import type { BookTextures } from "@/lib/textures";
import type { RenderMode } from "@/lib/types";
import { BookRig, CameraRig, SmokeQuad, type OrbitState, type PanState } from "./Book";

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
  return (
    <div className="scene-layer" aria-hidden="true">
      <Canvas
        flat
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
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
  );
}
