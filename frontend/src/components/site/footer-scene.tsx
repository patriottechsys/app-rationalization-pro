"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, CanvasTexture, Color, type Points } from "three";
import { LANES, VIEW_HEIGHT } from "@/components/site/footer-lanes";

const COUNT = 2400;
const LABEL_PX = 190; // right-hand space reserved for the HTML lane labels

// Colours come from globals.css tokens so the scene follows the design system.
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#ffffff";
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** Deterministic PRNG (mulberry32): same particle field on every render, no impure Math.random in render. */
function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Keeps the orthographic camera at a fixed world height so lanes line up with the HTML labels. */
function FitCamera() {
  const get = useThree((s) => s.get);
  const height = useThree((s) => s.size.height);
  useEffect(() => {
    const { camera } = get();
    camera.zoom = height / VIEW_HEIGHT;
    camera.updateProjectionMatrix();
  }, [get, height]);
  return null;
}

function Flow({ animate }: { animate: boolean }) {
  const points = useRef<Points>(null);
  const { size } = useThree();

  const data = useMemo(() => {
    const neutral = new Color(token("--threshold-bright"));
    const laneColors = LANES.map((l) => new Color(token(l.token)));
    // Assign particles to lanes in proportion to each category's share of spend.
    const cumulative = LANES.map((_, i) => LANES.slice(0, i + 1).reduce((s, l) => s + l.share, 0));
    const lane = new Uint8Array(COUNT);
    const seed = new Float32Array(COUNT * 4); // t0, speed, cloudY, jitter
    const random = prng(20261118);
    for (let i = 0; i < COUNT; i++) {
      const r = (i + 0.5) / COUNT;
      lane[i] = Math.max(0, cumulative.findIndex((c) => r <= c));
      seed[i * 4] = random();
      seed[i * 4 + 1] = 0.03 + random() * 0.035;
      seed[i * 4 + 2] = (random() + random() + random() - 1.5) * 1.3;
      seed[i * 4 + 3] = random() * 2 - 1;
    }
    return { neutral, laneColors, lane, seed, positions: new Float32Array(COUNT * 3), colors: new Float32Array(COUNT * 3), texture: dotTexture() };
  }, []);

  const write = (time: number) => {
    const p = points.current;
    if (!p) return;
    const width = size.width / (size.height / VIEW_HEIGHT);
    const left = -width / 2;
    const right = width / 2 - LABEL_PX / (size.height / VIEW_HEIGHT);
    // Mutate the GPU attribute buffers via the ref (R3F pattern), never the memoized seed data.
    const pos = p.geometry.getAttribute("position") as BufferAttribute;
    const col = p.geometry.getAttribute("color") as BufferAttribute;
    const pa = pos.array as Float32Array;
    const ca = col.array as Float32Array;
    const c = new Color();
    for (let i = 0; i < COUNT; i++) {
      const [t0, speed, cloudY, jitter] = [data.seed[i * 4], data.seed[i * 4 + 1], data.seed[i * 4 + 2], data.seed[i * 4 + 3]];
      const lane = LANES[data.lane[i]];
      const t = (t0 + time * speed) % 1;
      const sorted = smoothstep(0.3, 0.68, t);
      const wobble = Math.sin(time * 0.7 + jitter * 6) * 0.12 * (1 - sorted);
      pa[i * 3] = left + t * (right - left);
      pa[i * 3 + 1] = (cloudY + wobble) * (1 - sorted) + (lane.y + jitter * 0.13) * sorted;
      pa[i * 3 + 2] = jitter;
      // Fade in at the start and out at the end; the Eliminate stream retires early.
      const fadeOut = lane.retires ? 1 - smoothstep(0.72, 0.92, t) : 1 - smoothstep(0.93, 1, t);
      // Dense lanes overdraw under additive blending; scale brightness down by lane share to avoid white-out.
      const density = 1 / (1 + lane.share * 5);
      const alpha = smoothstep(0, 0.06, t) * fadeOut * (0.45 + 0.45 * sorted * density);
      c.copy(data.neutral).lerp(data.laneColors[data.lane[i]], sorted).multiplyScalar(alpha);
      ca[i * 3] = c.r;
      ca[i * 3 + 1] = c.g;
      ca[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  };

  // With frameloop "demand" (reduced motion) this runs once, leaving a still frame mid-flow.
  useFrame(({ clock }) => write(animate ? clock.elapsedTime : 8));

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={5.5}
        sizeAttenuation={false}
        map={data.texture}
        vertexColors
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

/** Decorative particle flow: an unsorted portfolio resolving into the four TIME streams. */
export default function FooterScene({ animate }: { animate: boolean }) {
  return (
    <Canvas
      aria-hidden
      orthographic
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 10], near: 0.1, far: 50 }}
      frameloop={animate ? "always" : "demand"}
      // Opaque canvas in the footer colour: additive blending needs a backdrop to add onto.
      gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}
      onCreated={({ scene }) => {
        scene.background = new Color(token("--color-background-inverted"));
      }}
    >
      <FitCamera />
      <Flow animate={animate} />
    </Canvas>
  );
}
