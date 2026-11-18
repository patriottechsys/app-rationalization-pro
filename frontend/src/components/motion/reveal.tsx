"use client";

import { useEffect, useRef } from "react";
import { animate, stagger, utils } from "animejs";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `prepare` on mount and `run` once when the element first enters the viewport. */
function useInView(run: (el: HTMLElement) => void, prepare?: (el: HTMLElement) => void) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    prepare?.(el);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          run(el);
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
    // run is stable per mount by design
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

type CountUpProps = { value: number; format?: "number" | "money" | "money-full" | "percent"; decimals?: number };

/**
 * Counts a number up from zero when it scrolls into view.
 * The final value is server-rendered, so crawlers and no-JS users always see the real figure.
 * The animation owns the text node, so a new value remounts it (and counts up again).
 */
export function CountUp(props: CountUpProps) {
  return <CountUpOnce key={props.value} {...props} />;
}

function CountUpOnce({ value, format = "number", decimals = 0 }: CountUpProps) {
  // Sign goes before the currency symbol: -$152,500, not $-152500.
  const fmt = (n: number): string => (n < 0 ? `-${fmt(-n)}` :
    format === "money-full"
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(n))
      : format === "money"
      ? n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`
      : format === "percent" ? `${n.toFixed(decimals)}%` : n.toFixed(decimals));
  const ref = useInView((el) => {
    const state = { n: 0 };
    animate(state, {
      n: value,
      duration: 1400,
      ease: "outExpo",
      onUpdate: () => { el.textContent = fmt(state.n); },
      onComplete: () => { el.textContent = fmt(value); },
    });
  });
  return <span ref={ref as React.RefObject<HTMLSpanElement>}>{fmt(value)}</span>;
}

/** Fades and lifts direct children into place, staggered, on first view. */
export function Reveal({ children, className, as: Tag = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "ul" | "ol" | "dl" }) {
  const ref = useInView(
    (el) => animate(Array.from(el.children), { opacity: [0, 1], translateY: [16, 0], duration: 700, delay: stagger(70), ease: "outExpo" }),
    (el) => utils.set(Array.from(el.children), { opacity: 0, translateY: 16 }),
  );
  return <Tag ref={ref as React.RefObject<never>} className={className}>{children}</Tag>;
}

/** Grows bars (elements with data-bar) from zero width on first view. */
export function GrowBars({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useInView(
    (el) => animate(el.querySelectorAll("[data-bar]"), { scaleX: [0, 1], duration: 1100, delay: stagger(60), ease: "outExpo" }),
    (el) => utils.set(el.querySelectorAll("[data-bar]"), { scaleX: 0, transformOrigin: "0% 50%" }),
  );
  return <div ref={ref as React.RefObject<HTMLDivElement>} className={className}>{children}</div>;
}
