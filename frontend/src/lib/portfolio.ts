// Pure portfolio helpers shared by server and client components.
import type { Application, TimeCategory } from "@/lib/api-types";

export const TIME_CATEGORIES: TimeCategory[] = ["Invest", "Tolerate", "Migrate", "Eliminate"];

// Plain-English meaning of each TIME category, for first-time readers.
export const TIME_VERBS: Record<TimeCategory, string> = {
  Invest: "Grow it",
  Tolerate: "Keep it",
  Migrate: "Move it",
  Eliminate: "Retire it",
};

// TIME thresholds used by src/rationalization/time_framework.py (TIMEThresholds defaults).
export const TIME_THRESHOLD = 6.0;

// Actions that act on a Migrate/Eliminate category (from ActionType in recommendation_engine.py).
/** Plain-English rating for a 0 to 10 score. 6 (the TIME threshold) is the passing mark. */
export type Rating = { label: "Strong" | "Good" | "Weak" | "Poor"; passes: boolean };
export function scoreRating(v: number): Rating {
  const label = v >= 8 ? "Strong" : v >= TIME_THRESHOLD ? "Good" : v >= 4 ? "Weak" : "Poor";
  return { label, passes: v >= TIME_THRESHOLD };
}

/** "8", "7.5": drop a trailing ".0" so scores read like everyday numbers. */
export const formatScore = (v: number) => (Number.isInteger(Math.round(v * 10) / 10) ? Math.round(v).toString() : v.toFixed(1));

const DISPOSING_ACTIONS = new Set(["Migrate", "Retire", "Consolidate", "Immediate Action Required"]);

/** The engine can recommend keeping an app it classified Migrate or Eliminate; surface that for a human decision. */
export function needsDecision(app: Pick<Application, "time_category" | "recommendation">): boolean {
  const disposing = app.time_category === "Migrate" || app.time_category === "Eliminate";
  return disposing && !DISPOSING_ACTIONS.has(app.recommendation ?? "");
}

export const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export const formatMoneyShort = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : formatMoney(n);

export function summarize(apps: Application[]) {
  const totalCost = apps.reduce((s, a) => s + (a.cost ?? 0), 0);
  const underReview = apps.filter((a) => a.time_category && a.time_category !== "Invest");
  return {
    count: apps.length,
    totalCost,
    underReviewCount: underReview.length,
    underReviewCost: underReview.reduce((s, a) => s + (a.cost ?? 0), 0),
    needsDecision: apps.filter(needsDecision),
    byCategory: Object.fromEntries(
      TIME_CATEGORIES.map((c) => [c, apps.filter((a) => a.time_category === c).length]),
    ) as Record<TimeCategory, number>,
  };
}
