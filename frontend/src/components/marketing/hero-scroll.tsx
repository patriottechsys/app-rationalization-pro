"use client";

import { useEffect, useRef, useState } from "react";
import { createTimeline, utils, type Timeline } from "animejs";
import { useLenis } from "lenis/react";
import { MouseScrollIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { DemoButton } from "@/components/site/actions";
import { sampleApps } from "@/content/sample-portfolio";
import { formatMoney, formatMoneyShort, summarize, TIME_CATEGORIES, TIME_THRESHOLD, TIME_VERBS } from "@/lib/portfolio";
import { LogoMark } from "@/components/site/logo";
import type { Application, TimeCategory } from "@/lib/api-types";

// Board geometry in design pixels; the board is scaled to fit its column.
const LANE_W = 200, BOARD_W = LANE_W * 4, BOARD_H = 500, CARD_W = 172, CARD_H = 64, TOP = 22, GAP = 74;
const PICKS: Record<string, string> = {
  "Microsoft 365": "Microsoft 365",
  "ServiceNow ITSM": "ServiceNow ITSM",
  "Body Camera Management": "Body Cameras",
  "Online Tax Payment Portal": "Tax Payments",
  "GIS Platform": "GIS Platform",
  "Records Management System (RMS)": "Records (RMS)",
  "Eligibility Determination System": "Eligibility",
  "Jail Management System": "Jail Management",
  "WIC Program Management": "WIC Program",
  "Network Monitoring (SolarWinds)": "SolarWinds",
  "Legacy Mainframe (CICS)": "Legacy Mainframe",
};
const VERB_WORDS = { Invest: "grow", Tolerate: "keep", Migrate: "move", Eliminate: "retire" } as const;

type Card = { app: Application; short: string; lane: number; sorted: { x: number; y: number }; scatter: { x: number; y: number; z: number; rz: number; rx: number } };

// Deterministic pseudo-random so server and client render the same scatter.
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const CARDS: Card[] = (() => {
  const perLane: number[] = [-1, -1, -1, -1];
  return Object.keys(PICKS)
    .map((n) => sampleApps.find((a) => a.name === n))
    .filter((a): a is Application => !!a?.time_category)
    .map((app, i) => {
      const lane = TIME_CATEGORIES.indexOf(app.time_category as TimeCategory);
      const slot = ++perLane[lane];
      return {
        app,
        short: PICKS[app.name],
        lane,
        sorted: { x: lane * LANE_W + (LANE_W - CARD_W) / 2, y: TOP + slot * GAP },
        scatter: {
          x: 10 + rand(i, 1) * (BOARD_W - CARD_W - 20),
          y: rand(i, 2) * (BOARD_H - CARD_H - 120),
          z: 90 + rand(i, 3) * 200,
          rz: (rand(i, 4) - 0.5) * 60,
          rx: (rand(i, 5) - 0.5) * 40,
        },
      };
    });
})();
const LANE_SPEND = TIME_CATEGORIES.map((c) => sampleApps.filter((a) => a.time_category === c).reduce((s, a) => s + a.cost, 0));
const S = summarize(sampleApps);
// The story the scroll tells: where the customer starts, where Rationalize steps in, what they leave with.
const STORY = [
  { title: "Your portfolio today", body: `${S.count} applications. ${formatMoneyShort(S.totalCost)} a year. Nobody can say which ones earn their keep.` },
  { title: "Rationalize scores each one", body: "Business value, tech health, security, strategic fit, cost and usage, measured on one scale." },
  { title: "Every app gets a decision", body: "Grow it, keep it, move it or retire it, with the reason written next to it." },
  { title: "You walk into the budget meeting with this", body: `${formatMoney(S.underReviewCost)} flagged for review. ${S.needsDecision.length} calls marked for a human.` },
] as const;

// Timeline phases, as fractions of the pinned scroll distance.
// Cards fall lane by lane between SORT_AT and SORT_END; the scanner travels with them (BEAM_FROM..BEAM_TO)
// and scores each card as it lands.
const SORT_AT = 0.12, SORT_END = 0.72, FALL = 0.2, BEAM_FROM = 0.22, BEAM_TO = 0.74, DECIDE_AT = 0.5, RESULT_AT = 0.82;
const laneStart = (lane: number) => SORT_AT + ((SORT_END - SORT_AT - FALL) * lane) / 3;
const laneDone = (lane: number) => laneStart(lane) + FALL;

/**
 * Scroll-driven hero: scattered applications get scored, sort into the four TIME lanes and
 * light up the matching verb in the headline. Scroll progress seeks an anime.js timeline.
 */
export function HeroScroll() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tl = useRef<Timeline | null>(null);
  const [scale, setScale] = useState(1);

  // Fit the board to its column.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1.05, e.contentRect.width / (BOARD_W + 60))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build the timeline once; it never plays on its own, scroll seeks it.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const q = <T extends Element>(sel: string) => Array.from(root.querySelectorAll<T>(sel));
    const cards = q<HTMLElement>("[data-card]");
    const dots = q<HTMLElement>("[data-dot]");
    const retired = cards.filter((c) => c.dataset.retire === "true");
    const verbs = q<HTMLElement>("[data-verb]");
    const at = (i = 0) => CARDS[i];
    const color = (c: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${c.toLowerCase()}-bright`).trim();

    cards.forEach((el, i) => utils.set(el, { translateX: at(i).scatter.x, translateY: at(i).scatter.y, translateZ: at(i).scatter.z, rotateZ: at(i).scatter.rz, rotateX: at(i).scatter.rx }));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const D = 10000; // timeline length in ms; scroll maps 0..1 onto it
    const t = createTimeline({ autoplay: false, defaults: { ease: "inOutQuad" } })
      .add(cards, {
        translateX: (_?: unknown, i = 0) => at(i).sorted.x,
        translateY: (_?: unknown, i = 0) => at(i).sorted.y,
        translateZ: 0,
        rotateZ: 0,
        rotateX: 0,
        duration: FALL * D,
        delay: (_?: unknown, i = 0) => (laneStart(at(i).lane) - SORT_AT) * D,
        ease: "outCubic",
      }, SORT_AT * D)
      .add(dots, { opacity: [0, 1], scale: [0.4, 1], duration: 0.04 * D, delay: (_?: unknown, i = 0) => (laneDone(at(i).lane) - 0.03 - SORT_AT) * D }, SORT_AT * D)
      .add(retired, { opacity: [1, 0.35], scale: [1, 0.92], duration: 0.08 * D }, (SORT_END + 0.04) * D);
    verbs.forEach((v) => {
      const lane = Number(v.dataset.lane);
      t.add(v, { color: ["rgb(255,255,255)", color(TIME_CATEGORIES[lane])], duration: 0.05 * D }, (laneDone(lane) - 0.03) * D);
    });
    tl.current = t;
    t.seek(reduced ? D : 0);
    return () => {
      t.revert();
      tl.current = null;
    };
  }, []);

  // Map scroll position to timeline time; update lane totals and step chips without re-rendering React.
  const sync = () => {
    const root = section.current, t = tl.current;
    if (!root || !t) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rect = root.getBoundingClientRect();
    const range = Math.max(1, root.offsetHeight - window.innerHeight);
    const p = reduced ? 1 : Math.min(1, Math.max(0, -rect.top / range));
    t.seek(p * t.duration);
    // Scanner: travels across the lanes as their cards land; each landed card's score bars fill as it passes.
    const bp = (p - BEAM_FROM) / (BEAM_TO - BEAM_FROM);
    const beam = root.querySelector<HTMLElement>("[data-beam]");
    if (beam) {
      beam.style.transform = `translateX(${Math.min(1, Math.max(0, bp)) * BOARD_W}px) translateZ(40px)`;
      beam.style.opacity = String(bp <= 0 || bp >= 1 ? 0 : Math.min(1, bp * 10, (1 - bp) * 10));
    }
    root.querySelectorAll<HTMLElement>("[data-card]").forEach((card) => {
      const c = CARDS[Number(card.dataset.index)];
      const fill = Math.min(1, Math.max(0, (bp - (c.sorted.x + CARD_W / 2) / BOARD_W) * 8));
      card.querySelectorAll<HTMLElement>("[data-bar]").forEach((bar) => (bar.style.transform = `scaleX(${fill})`));
    });
    root.querySelectorAll<HTMLElement>("[data-total]").forEach((el) => {
      const lane = Number(el.dataset.total);
      const start = laneDone(lane) - 0.12;
      const k = Math.min(1, Math.max(0, (p - start) / 0.12));
      el.textContent = formatMoneyShort(Math.round(LANE_SPEND[lane] * k));
    });
    const step = p < SORT_AT ? 0 : p < DECIDE_AT ? 1 : p < RESULT_AT ? 2 : 3;
    root.querySelectorAll<HTMLElement>("[data-step]").forEach((el) => (el.dataset.active = String(Number(el.dataset.step) === step)));
    root.style.setProperty("--hint", String(1 - Math.min(1, p / 0.08)));
  };
  useLenis(sync);
  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  });

  // Elements marked suppressHydrationWarning are animation-owned: anime.js rewrites their
  // transform/colour/text on mount, so their attributes legitimately differ from the server HTML.
  return (
    <section ref={section} suppressHydrationWarning aria-label="How Rationalize sorts a portfolio" className="relative h-[230svh] bg-inverse text-on-inverse max-md:h-[180svh]">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        {/* Floor glow and grid */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_70%_70%,rgb(255_255_255/0.06),transparent_70%)]" />
        <div className="page-container relative grid flex-1 items-center gap-10 pt-[calc(var(--nav-height)+1.5rem)] pb-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="relative z-10">
            <h1 className="font-display text-display-1 text-balance text-on-inverse">
              Know which apps to{" "}
              {TIME_CATEGORIES.map((c, i) => (
                <span key={c}>
                  <span data-verb data-lane={i} suppressHydrationWarning className="text-on-inverse">{VERB_WORDS[c]}</span>
                  {i < 2 ? ", " : i === 2 ? " or " : "."}
                </span>
              ))}
            </h1>
            <div className="relative mt-8 min-h-36 max-w-md" aria-live="polite">
              {STORY.map((st, i) => (
                <div
                  key={st.title}
                  data-step={i}
                  data-active={i === 0}
                  suppressHydrationWarning
                  className="absolute inset-0 translate-y-2 opacity-0 transition-[opacity,transform] duration-500 ease-emphasized data-[active=true]:translate-y-0 data-[active=true]:opacity-100"
                >
                  <p className="flex items-center gap-3 font-display text-title text-on-inverse">
                    <span className="grid size-7 place-items-center rounded-full bg-white text-sm font-bold text-primary">{i + 1}</span>
                    {st.title}
                  </p>
                  <p className="mt-2 text-lede text-on-inverse/70">{st.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-start gap-3">
              <DemoButton size="lg" variant="secondary" className="bg-on-inverse text-inverse" />
              <Button size="lg" variant="ghost" label="See the numbers" href="#numbers" className="text-on-inverse hover:text-on-inverse" />
            </div>
          </div>

          <div ref={stage} aria-hidden className="relative" style={{ height: (BOARD_H + 40) * scale }}>
            <div className="absolute top-0 left-1/2 origin-top" style={{ width: BOARD_W, transform: `translateX(-50%) scale(${scale})`, perspective: 1500 }}>
              <div
                ref={board}
                className="relative rounded-2xl border border-white/10"
                style={{
                  width: BOARD_W,
                  height: BOARD_H,
                  transformStyle: "preserve-3d",
                  transform: "rotateX(48deg) rotateZ(-10deg)",
                  backgroundImage: "linear-gradient(rgb(255 255 255/0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255/0.05) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              >
                {TIME_CATEGORIES.map((c, i) => (
                  <div key={c} className="absolute inset-y-0" style={{ left: i * LANE_W, width: LANE_W }}>
                    <div className="absolute inset-x-2 inset-y-2 rounded-xl" style={{ background: `linear-gradient(to top, color-mix(in oklab, var(--${c.toLowerCase()}-bright) 22%, transparent), transparent 70%)` }} />
                    <div className="absolute inset-x-4 bottom-4">
                      <p className="flex items-center gap-2 text-[16px] font-semibold text-on-inverse">
                        <i className="size-2.5 rounded-full" style={{ background: `var(--${c.toLowerCase()}-bright)` }} />
                        {c}
                      </p>
                      <p className="text-[14px] text-on-inverse/65">
                        {TIME_VERBS[c]} · <span data-total={i} suppressHydrationWarning className="font-display tabular-nums text-on-inverse">$0</span>
                      </p>
                    </div>
                  </div>
                ))}
                <div data-beam suppressHydrationWarning className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px opacity-0" style={{ transform: "translateZ(40px)" }}>
                  <div className="absolute inset-y-0 -left-6 w-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.35),transparent)]" />
                  <div className="absolute inset-y-0 left-0 w-px bg-white" />
                  <div className="absolute -bottom-11 left-0 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white py-1 pr-3 pl-1 text-[14px] font-semibold whitespace-nowrap text-primary shadow-md">
                    <LogoMark className="size-5" /> Rationalize is scoring
                  </div>
                </div>
                {CARDS.map((card) => {
                  const cat = card.app.time_category as TimeCategory;
                  return (
                    <div
                      key={card.app.id}
                      data-card
                      data-index={CARDS.indexOf(card)}
                      suppressHydrationWarning
                      data-retire={cat === "Eliminate"}
                      className="absolute top-0 left-0 rounded-lg bg-card px-3.5 py-2.5 text-primary shadow-lg"
                      style={{ width: CARD_W, height: CARD_H, transform: `translateX(${card.scatter.x}px) translateY(${card.scatter.y}px) translateZ(${card.scatter.z}px) rotateZ(${card.scatter.rz}deg) rotateX(${card.scatter.rx}deg)` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[14px] leading-tight font-semibold">{card.short}</p>
                        <i data-dot suppressHydrationWarning className="size-2.5 shrink-0 rounded-full opacity-0" style={{ background: `var(--${cat.toLowerCase()})` }} />
                      </div>
                      <div className="mt-2 flex flex-col gap-1">
                        {[card.app.time_bv_score ?? 0, card.app.time_tq_score ?? 0].map((v, k) => (
                          <span key={k} className="relative h-1 rounded-full bg-muted">
                            <span data-bar suppressHydrationWarning className="absolute inset-y-0 left-0 origin-left scale-x-0 rounded-full bg-primary/75" style={{ width: `${v * 10}%` }} />
                            <span className="absolute -inset-y-0.5 w-px bg-primary/40" style={{ left: `${TIME_THRESHOLD * 10}%` }} />
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <p aria-hidden className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 text-sm text-on-inverse/60" style={{ opacity: "var(--hint, 1)" }}>
          <MouseScrollIcon className="size-5 animate-bounce" /> Scroll to sort
        </p>
      </div>
    </section>
  );
}
