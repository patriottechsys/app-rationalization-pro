import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("keeps custom type-scale sizes alongside text colours", () => {
    expect(cn("font-display text-stat", "text-primary")).toBe("font-display text-stat text-primary");
  });
  it("still lets a later size override an earlier one", () => {
    expect(cn("text-stat", "text-stat-xl")).toBe("text-stat-xl");
  });
});
