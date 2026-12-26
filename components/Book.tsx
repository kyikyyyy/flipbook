"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import type { BookController } from "@/lib/bookController";
import { BOOK_LEAF_GAP, BOOK_LEAF_THICKNESS } from "@/lib/bookController";
import type { BookTextures } from "@/lib/textures";
import type { RenderMode } from "@/lib/types";

export const PW = 1.4;
export const PH = 2.0;

/** Seberapa besar buku memenuhi layar (world units) untuk tiap mode. */
export const CAMERA_FIT = {
  spread: { w: PW * 2 * 1.1, h: PH * 1.28 },
  single: { w: PW * 1.07, h: PH * 1.14 },
} as const;

/** Bidang pandang untuk pratinjau buku tertutup sebelum dibuka (bisa diputar). */
export const INSPECT_FIT = { w: PW * 1.55, h: PH * 1.9 } as const;

/** Batas zoom kamera saat buku terbuka (1 = muat layar). */
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2.4;

/** Rotasi awal buku tertutup di pratinjau (radian). */
export interface OrbitState {
  yaw: number;
  pitch: number;
  roll: number;
}
export const ORBIT_START: OrbitState = { yaw: -0.52, pitch: 0.16, roll: -0.09 };

/** Pergeseran kamera saat buku diperbesar (world units, titik tengah pandang). */
export interface PanState {
  x: number;
  y: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* -------------------------------------------------------------------------- */
/*  Materials                                                                  */
/* -------------------------------------------------------------------------- */

const PAGE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PAGE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uShade;
  varying vec2 vUv;
  void main() {
    vec3 col = texture2D(uMap, vUv).rgb;
    // Halaman yang sedang terangkat sedikit diredupkan supaya terasa 3D.
    float shade = 1.0 - uShade * 0.16;
    gl_FragColor = vec4(col * shade, 1.0);
    #include <colorspace_fragment>
  }
`;

function makePageMaterial(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uShade: { value: 0 },
    },
    vertexShader: PAGE_VERT,
    fragmentShader: PAGE_FRAG,
  });
}

/* -------------------------------------------------------------------------- */
/*  Leaf (satu lembar daun: depan + belakang)                                  */
/* -------------------------------------------------------------------------- */

interface LeafProps {
  index: number;
  controller: BookController;
  mode: RenderMode;
  front: THREE.Texture;
  back: THREE.Texture;
  geometry: THREE.BufferGeometry;
  edgeColor: string;
}

function Leaf({ index, controller, mode, front, back, geometry, edgeColor }: LeafProps) {
  const ref = useRef<THREE.Mesh>(null);

  const { materials, dispose } = useMemo(() => {
    const frontMat = makePageMaterial(front);
    const backMat = makePageMaterial(back);
    const edgeMat = new THREE.MeshBasicMaterial({ color: edgeColor });
    const edgeBack = new THREE.MeshBasicMaterial({ color: "#d6e8f7" });
    // BoxGeometry face order: +x, -x, +y, -y, +z (depan), -z (belakang)
    return {
      materials: [edgeMat, edgeBack, edgeMat, edgeBack, frontMat, backMat],
      dispose: () => {
        frontMat.dispose();
        backMat.dispose();
        edgeMat.dispose();
        edgeBack.dispose();
      },
    };
    // Tekstur dibuat ulang saat mode/halaman berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front, back, edgeColor]);

  useEffect(() => dispose, [dispose]);

  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const p = clamp01(controller.progress[index] ?? 0);
    const n = controller.leafCount;
    const gap = BOOK_LEAF_GAP;
    const base = -((n - 1) * gap) / 2;
    // Tinggi tumpukan mengikuti jumlah halaman yang sudah berpindah sisi.
    const z = base + gap * (n - 1 - index + p * (2 * index - n + 1));
    const arc = Math.sin(Math.PI * p);
    g.rotation.y = -Math.PI * p;
    g.rotation.z = arc * 0.012 * (index % 2 === 0 ? 1 : -1);
    g.position.z = z + arc * (mode === "spread" ? 0.2 : 0.16);
    g.position.y = arc * 0.028;
    // Di mode single, halaman yang sudah selesai dibalik digeser keluar layar.
    g.position.x = mode === "single" ? -0.1 * PW * p * p : 0;
    const shade = arc * 0.9;
    (materials[4] as THREE.ShaderMaterial).uniforms.uShade.value = shade;
    (materials[5] as THREE.ShaderMaterial).uniforms.uShade.value = shade;
  });

  return <mesh ref={ref} geometry={geometry} material={materials} />;
}

/* -------------------------------------------------------------------------- */
/*  Camera rig                                                                 */
/* -------------------------------------------------------------------------- */

export function CameraRig({
  mode,
  inspect,
  zoomRef,
  panRef,
}: {
  mode: RenderMode;
  inspect: boolean;
  zoomRef: RefObject<number>;
  panRef: RefObject<PanState>;
}) {
  const { camera, size } = useThree();
  const target = useRef({ x: 0, y: 0, z: 5 });
  const initialized = useRef(false);
  const shownZoom = useRef(1);

  useFrame((state, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const fit = inspect ? INSPECT_FIT : CAMERA_FIT[mode];
    const targetZoom = inspect ? 1 : Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoomRef.current ?? 1));
    shownZoom.current += (targetZoom - shownZoom.current) * (1 - Math.exp(-delta * 9));
    const fitW = fit.w / shownZoom.current;
    const fitH = fit.h / shownZoom.current;
    const visibleH = Math.max(fitH, fitW / aspect);
    const visibleW = visibleH * aspect;
    const pan = panRef.current;
    if (Math.abs(targetZoom - 1) < 0.02) {
      // Kembali ke 1x: posisi pan pelan-pelan berpusat lagi.
      const kp = 1 - Math.exp(-delta * 12);
      pan.x += (0 - pan.x) * kp;
      pan.y += (0 - pan.y) * kp;
    }
    const margin = 0.2;
    const maxPanX =
      visibleW >= PW * 2 ? Math.max(0, visibleW / 2 - PW - margin) : Math.max(0, PW - visibleW / 2);
    const maxPanY =
      visibleH >= PH ? Math.max(0, visibleH / 2 - PH / 2 - margin) : Math.max(0, PH / 2 - visibleH / 2);
    pan.x = Math.min(maxPanX, Math.max(-maxPanX, pan.x));
    pan.y = Math.min(maxPanY, Math.max(-maxPanY, pan.y));
    const fov = (cam.fov * Math.PI) / 180;
    const dist = visibleH / (2 * Math.tan(fov / 2));
    target.current.z = dist;
    // Parallax halus mengikuti pointer, ditumpuk di atas pan saat zoom.
    const px = state.pointer.x || 0;
    const py = state.pointer.y || 0;
    target.current.x = pan.x + px * 0.09;
    target.current.y = pan.y + py * 0.05;
    if (!initialized.current) {
      initialized.current = true;
      cam.position.set(target.current.x, target.current.y, dist + 0.9);
    }
    const k = 1 - Math.exp(-delta * 4.5);
    cam.position.x += (target.current.x - cam.position.x) * k;
    cam.position.y += (target.current.y - cam.position.y) * k;
    cam.position.z += (target.current.z - cam.position.z) * k;
    cam.lookAt(pan.x, pan.y, 0);
  });

  return null;
}

/* -------------------------------------------------------------------------- */
/*  Smoke background (fullscreen quad, clip-space)                             */
/* -------------------------------------------------------------------------- */

const SMOKE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const SMOKE_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uWarmth;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = m * p;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);
    float t = uTime * 0.035;

    vec2 q = vec2(
      fbm(p * 1.1 + vec2(0.0, t)),
      fbm(p * 1.1 + vec2(5.2, -t * 0.8))
    );
    float f = fbm(p * 1.6 + q * 1.6 + vec2(t * 0.5, -t * 0.25));
    float smoke = smoothstep(0.3, 0.9, f);

    // Sky-blue night with a soft skylight behind the book.
    vec2 gp = (vUv - vec2(0.5, 0.44)) * vec2(aspect * 0.8, 1.2);
    float glow = exp(-length(gp) * 2.1);
    float glowWide = exp(-length(gp) * 1.05);

    float warmth = clamp(uWarmth, 0.0, 1.0);
    // Linear-space colours (the renderer converts to sRGB at the end).
    vec3 base = vec3(0.0016, 0.006, 0.014);
    vec3 deep = vec3(0.010, 0.035, 0.075);
    vec3 sky = vec3(0.065, 0.20, 0.36);
    vec3 glowCol = vec3(0.42, 0.72, 1.0);

    vec3 col = base;
    // Deep ocean smoke, heavier around the skylight.
    col += deep * smoke * (0.4 + 0.85 * glowWide) * (0.55 + 0.8 * warmth);
    // A drift of cerulean in the denser folds.
    col += sky * smoothstep(0.42, 0.86, f) * q.y * (0.35 + 0.65 * warmth) * 0.55;
    // Skylight glow behind the book.
    col += glowCol * glow * (0.04 + 0.10 * f) * (0.35 + 0.65 * warmth);

    // Vignette: keeps focus on the book.
    float vig = smoothstep(1.15, 0.3, length((vUv - 0.5) * vec2(aspect * 0.82, 1.0)));
    col *= mix(0.38, 1.0, vig);

    // Fine film grain.
    float g = hash(vUv * uResolution + fract(uTime) * 91.7);
    col += (g - 0.5) * 0.018;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function SmokeQuad({ warmthRef }: { warmthRef: RefObject<number> }) {
  const { size } = useThree();
  const reduced = useRef(prefersReducedMotion()).current;
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWarmth: { value: warmthRef.current ?? 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state, delta) => {
    if (!reduced) uniforms.uTime.value = state.clock.elapsedTime;
    const target = warmthRef.current ?? 0;
    uniforms.uWarmth.value += (target - uniforms.uWarmth.value) * (1 - Math.exp(-delta * 1.9));
    uniforms.uResolution.value.set(
      size.width * Math.min(window.devicePixelRatio || 1, 2),
      size.height * Math.min(window.devicePixelRatio || 1, 2),
    );
  });

  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={SMOKE_VERT}
        fragmentShader={SMOKE_FRAG}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/*  Book rig                                                                   */
/* -------------------------------------------------------------------------- */

const SPREAD_LEAVES: { front: number; back: number | null; edge: string }[] = [
  { front: 0, back: 1, edge: "#1a4d78" },
  { front: 2, back: 3, edge: "#d6e8f7" },
  { front: 4, back: 5, edge: "#d6e8f7" },
  { front: 6, back: 6, edge: "#1a4d78" },
];

interface BookRigProps {
  controller: BookController;
  textures: BookTextures;
  mode: RenderMode;
  /** Menaikkan angka tiap kali buku harus "masuk" lagi (mis. setelah reload). */
  enterKey: number;
  /** Pratinjau buku tertutup: bisa diputar bebas sebelum dibuka. */
  inspect: boolean;
  orbitRef: RefObject<OrbitState>;
}

export function BookRig({ controller, textures, mode, enterKey, inspect, orbitRef }: BookRigProps) {
  const wrap = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const offset = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  const shownOrbit = useRef<OrbitState>({ ...ORBIT_START });
  const reduced = useRef(prefersReducedMotion()).current;

  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(PW, PH, BOOK_LEAF_THICKNESS);
    // Engsel di x = 0 (spine), halaman membentang ke +x.
    g.translate(PW / 2, 0, 0);
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const leaves = useMemo(() => {
    if (mode === "spread") {
      return SPREAD_LEAVES.map((l) => ({
        front: textures.pages[l.front],
        back: l.back === null ? textures.endpaper : textures.pages[l.back],
        edge: l.edge,
      }));
    }
    return textures.pages.map((t) => ({ front: t, back: textures.endpaper, edge: "#d6e8f7" }));
  }, [mode, textures]);

  const spineDepth = (leaves.length - 1) * BOOK_LEAF_GAP + BOOK_LEAF_THICKNESS + 0.008;
  const spineGeometry = useMemo(() => new THREE.BoxGeometry(0.016, PH - 0.006, spineDepth), [spineDepth]);
  const spineMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: "#123c60" }), []);
  useEffect(() => () => spineGeometry.dispose(), [spineGeometry]);
  useEffect(() => () => spineMaterial.dispose(), [spineMaterial]);

  // Animasi masuk: buku melayang naik dari bawah-depan lalu menetap.
  useEffect(() => {
    const g = wrap.current;
    if (!g) return;
    if (prefersReducedMotion()) {
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      return;
    }
    g.position.set(0, -5.4, 2.6);
    g.rotation.set(0.5, 0, -0.12);
    g.scale.setScalar(0.84);
    const tl = gsap.timeline();
    tl.to(g.position, { x: 0, y: 0, z: 0, duration: 2.5, ease: "power3.out" }, 0);
    tl.to(g.rotation, { x: 0, y: 0, z: 0, duration: 2.7, ease: "power3.out" }, 0);
    tl.to(g.scale, { x: 1, y: 1, z: 1, duration: 2.5, ease: "power3.out" }, 0);
    return () => {
      tl.kill();
    };
    // Sengaja hanya dipicu enterKey: perubahan mode tidak memutar ulang animasi masuk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterKey]);

  useFrame((state, delta) => {
    if (offset.current) {
      offset.current.position.x = mode === "spread" ? (-PW / 2) * (1 - clamp01(controller.progress[0] ?? 0)) : -PW / 2;
    }
    if (orbit.current) {
      const targetYaw = inspect ? orbitRef.current.yaw : 0;
      const targetPitch = inspect ? orbitRef.current.pitch : 0;
      const targetRoll = inspect ? orbitRef.current.roll : 0;
      const k = 1 - Math.exp(-delta * (inspect ? 11 : 5.5));
      shownOrbit.current.yaw += (targetYaw - shownOrbit.current.yaw) * k;
      shownOrbit.current.pitch += (targetPitch - shownOrbit.current.pitch) * k;
      shownOrbit.current.roll += (targetRoll - shownOrbit.current.roll) * k;
      orbit.current.rotation.set(shownOrbit.current.pitch, shownOrbit.current.yaw, shownOrbit.current.roll);
    }
    const t = state.clock.elapsedTime;
    if (float.current && !reduced) {
      float.current.position.y = Math.sin(t * 0.55) * 0.022;
      float.current.rotation.x = Math.sin(t * 0.4) * 0.012;
      float.current.rotation.y = Math.sin(t * 0.33 + 1.2) * 0.02;
      float.current.rotation.z = Math.sin(t * 0.27 + 2.1) * 0.008;
    }
  });

  // Pose awal animasi masuk dipasang langsung di JSX: kalau baru di-set di
  // useEffect, frame pertama sempat menampilkan buku di posisi akhir.
  const enterPose = reduced
    ? { position: [0, 0, 0] as [number, number, number], rotation: [0, 0, 0] as [number, number, number], scale: 1 }
    : {
        position: [0, -5.4, 2.6] as [number, number, number],
        rotation: [0.5, 0, -0.12] as [number, number, number],
        scale: 0.84,
      };

  return (
    <group ref={wrap} position={enterPose.position} rotation={enterPose.rotation} scale={enterPose.scale}>
      <group ref={orbit}>
        <group ref={offset}>
          <group ref={float}>
            {leaves.map((leaf, i) => (
              <Leaf
                key={`${mode}-${i}-${leaf.front.uuid}`}
                index={i}
                controller={controller}
                mode={mode}
                front={leaf.front}
                back={leaf.back}
                geometry={geometry}
                edgeColor={leaf.edge}
              />
            ))}
            <mesh geometry={spineGeometry} material={spineMaterial} position={[-0.008, 0, 0]} />
          </group>
        </group>
      </group>
    </group>
  );
}
