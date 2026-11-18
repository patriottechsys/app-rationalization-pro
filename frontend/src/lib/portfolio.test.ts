import { describe, expect, it } from "vitest";
import { formatScore, needsDecision, scoreRating, summarize } from "./portfolio";
import type { Application } from "./api-types";

const app = (over: Partial<Application>): Application =>
  ({ id: "x", name: "x", cost: 0, time_category: null, recommendation: null, ...over }) as Application;

describe("needsDecision", () => {
  it("flags Migrate/Eliminate apps whose action keeps them", () => {
    expect(needsDecision({ time_category: "Eliminate", recommendation: "Tolerate" })).toBe(true);
    expect(needsDecision({ time_category: "Migrate", recommendation: "Maintain" })).toBe(true);
  });
  it("accepts actions that dispose of the app", () => {
    for (const action of ["Migrate", "Retire", "Consolidate", "Immediate Action Required"]) {
      expect(needsDecision({ time_category: "Eliminate", recommendation: action })).toBe(false);
    }
  });
  it("never flags Invest or Tolerate apps", () => {
    expect(needsDecision({ time_category: "Invest", recommendation: "Maintain" })).toBe(false);
    expect(needsDecision({ time_category: "Tolerate", recommendation: "Tolerate" })).toBe(false);
  });
});

describe("summarize", () => {
  it("totals spend and counts apps under review", () => {
    const s = summarize([
      app({ cost: 100, time_category: "Invest", recommendation: "Invest" }),
      app({ cost: 50, time_category: "Eliminate", recommendation: "Tolerate" }),
      app({ cost: 25, time_category: null }),
    ]);
    expect(s.totalCost).toBe(175);
    expect(s.underReviewCount).toBe(1);
    expect(s.underReviewCost).toBe(50);
    expect(s.needsDecision).toHaveLength(1);
    expect(s.byCategory).toEqual({ Invest: 1, Tolerate: 0, Migrate: 0, Eliminate: 1 });
  });
});

describe("scoreRating", () => {
  it("rates scores in plain words with 6 as the passing mark", () => {
    expect(scoreRating(10)).toEqual({ label: "Strong", passes: true });
    expect(scoreRating(6)).toEqual({ label: "Good", passes: true });
    expect(scoreRating(5.9)).toEqual({ label: "Weak", passes: false });
    expect(scoreRating(3)).toEqual({ label: "Poor", passes: false });
  });
  it("formats scores without a trailing .0", () => {
    expect(formatScore(10)).toBe("10");
    expect(formatScore(6.4)).toBe("6.4");
    expect(formatScore(4.96)).toBe("5");
  });
});
