"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ReactLenis, useLenis } from "lenis/react";

const NAV_OFFSET = -72; // keeps anchor targets clear of the sticky top bar

// Overlays (sheets, menus, popovers) scroll natively; Lenis must not hijack their wheel events.
const preventInside = (node: HTMLElement) =>
  !!node.closest('[role="dialog"], [data-lenis-prevent], [data-radix-popper-content-wrapper], [data-slot="navigation-menu-content"]');

/** Pauses page smoothing while Radix locks body scroll (sheet or dialog open). */
function ScrollLockSync() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const sync = () => (document.body.hasAttribute("data-scroll-locked") ? lenis.stop() : lenis.start());
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });
    return () => observer.disconnect();
  }, [lenis]);
  return null;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  // Server render assumes reduced motion (no Lenis); the client reads the real preference.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => true);

  // Same tree on server and client (no remount after hydration); reduced motion keeps native wheel scrolling.
  return (
    <ReactLenis root options={{ lerp: 0.12, smoothWheel: !reduced, anchors: { offset: NAV_OFFSET }, prevent: preventInside, autoRaf: true }}>
      <ScrollLockSync />
      {children}
    </ReactLenis>
  );
}
