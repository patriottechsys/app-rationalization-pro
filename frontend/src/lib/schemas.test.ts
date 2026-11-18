import { describe, expect, it } from "vitest";
import { applicationInputSchema, emptyApplication, portfolioInputSchema, toApplicationPayload } from "./schemas";

describe("applicationInputSchema", () => {
  it("accepts a complete application", () => {
    expect(applicationInputSchema.safeParse({ ...emptyApplication, name: "Jail Management" }).success).toBe(true);
  });
  it("rejects a blank name, out-of-range scores and fractional users", () => {
    const r = applicationInputSchema.safeParse({ ...emptyApplication, name: "  ", business_value: 11, usage: 2.5 });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["name", "business_value", "usage"]));
  });
  it("rejects NaN from an empty number input", () => {
    expect(applicationInputSchema.safeParse({ ...emptyApplication, name: "x", cost: Number.NaN }).success).toBe(false);
  });
  it("converts to the API payload", () => {
    const p = toApplicationPayload({ ...emptyApplication, name: "x", redundancy: true, vendor: "" });
    expect(p.redundancy).toBe(1);
    expect(p.vendor).toBeNull();
  });
});

describe("portfolioInputSchema", () => {
  it("trims and requires a name", () => {
    expect(portfolioInputSchema.safeParse({ name: "   ", organization: "" }).success).toBe(false);
    expect(portfolioInputSchema.parse({ name: "  County  ", organization: "" }).name).toBe("County");
  });
});
