"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpIcon } from "@phosphor-icons/react/ssr";
import { useLenis } from "lenis/react";
import { Button } from "@astryxdesign/core/Button";
import { LANES } from "@/components/site/footer-lanes";

// three.js is ~150 KB gzipped: load it only in the browser, only when the footer approaches the viewport.
const FooterScene = dynamic(() => import("@/components/site/footer-scene"), { ssr: false });

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const hasWebGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

export function FooterVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => true);
  const webgl = useSyncExternalStore(() => () => {}, hasWebGL, () => false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Mount early (600px ahead), animate only while actually on screen.
    const preload = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    const onScreen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    preload.observe(el);
    onScreen.observe(el);
    return () => {
      preload.disconnect();
      onScreen.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="relative h-72 w-full md:h-96">
      {/* Static glow shows while the scene loads, and stays as the fallback without WebGL. */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_35%_50%,rgb(255_255_255/0.07),transparent_60%)]" />
      {near && webgl && <FooterScene animate={visible && !reduced} />}
      <p className="pointer-events-none absolute top-0 left-0 text-label text-on-inverse/60">Unsorted portfolio →</p>
      <ul className="pointer-events-none absolute inset-y-0 right-0 w-44">
        {LANES.map((l) => (
          <li key={l.category} className="absolute right-0 -translate-y-1/2 text-right" style={{ top: `${l.topPct}%` }}>
            <span className="block font-display text-stat-sm" style={{ color: `var(${l.token})` }}>{l.spend}</span>
            <span className="text-label text-on-inverse/70">{l.category} · {l.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BackToTop() {
  const lenis = useLenis();
  return (
    <Button
      variant="ghost"
      size="sm"
      label="Back to top"
      icon={<ArrowUpIcon aria-hidden />}
      className="text-on-inverse/80 hover:text-on-inverse"
      onClick={() => (lenis ? lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: "smooth" }))}
    />
  );
}
