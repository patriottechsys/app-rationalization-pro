// Lane layout shared by the WebGL flow and its HTML labels, so they always line up.
import { sampleApps } from "@/content/sample-portfolio";
import { formatMoneyShort, TIME_CATEGORIES } from "@/lib/portfolio";
import type { TimeCategory } from "@/lib/api-types";

export const VIEW_HEIGHT = 4; // world units mapped to the canvas height

const LANE_Y: Record<TimeCategory, number> = { Invest: 1.2, Tolerate: 0.4, Migrate: -0.4, Eliminate: -1.2 };
const total = sampleApps.reduce((s, a) => s + a.cost, 0) || 1;

const spendOf = (c: TimeCategory) => sampleApps.filter((a) => a.time_category === c).reduce((s, a) => s + a.cost, 0);
// Small floor keeps tiny categories visible as a stream; shares are re-normalized to sum to 1.
const floored = TIME_CATEGORIES.map((c) => Math.max(spendOf(c) / total, 0.06));
const flooredSum = floored.reduce((s, v) => s + v, 0);

export const LANES = TIME_CATEGORIES.map((c, i) => {
  const spend = spendOf(c);
  return {
    category: c,
    y: LANE_Y[c],
    share: floored[i] / flooredSum,
    pct: Math.round((spend / total) * 100),
    spend: formatMoneyShort(spend),
    token: `--${c.toLowerCase()}-bright`,
    retires: c === "Eliminate",
    /** Label position as a percentage from the top of the canvas. */
    topPct: ((VIEW_HEIGHT / 2 - LANE_Y[c]) / VIEW_HEIGHT) * 100,
  };
});
