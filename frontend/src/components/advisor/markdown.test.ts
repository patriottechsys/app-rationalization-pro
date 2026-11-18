import { describe, expect, it } from "vitest";
import { parseBlocks, parseInline } from "./markdown";

describe("parseBlocks", () => {
  it("splits headings, lists and paragraphs", () => {
    const src = "## Plan\nFirst line\nsecond line\n\n- one\n- two\n\n1. a\n2) b\n---\nEnd";
    expect(parseBlocks(src)).toEqual([
      { kind: "h", text: "Plan" },
      { kind: "p", text: "First line\nsecond line" },
      { kind: "ul", items: ["one", "two"] },
      { kind: "ol", items: ["a", "b"] },
      { kind: "p", text: "End" },
    ]);
  });

  it("returns nothing for blank input", () => {
    expect(parseBlocks("  \n\n")).toEqual([]);
  });
});

describe("parseInline", () => {
  it("finds bold, italic and code, and keeps other text verbatim", () => {
    expect(parseInline("a **b** *c* `d` <script>")).toEqual([
      { kind: "text", text: "a " },
      { kind: "b", text: "b" },
      { kind: "text", text: " " },
      { kind: "i", text: "c" },
      { kind: "text", text: " " },
      { kind: "code", text: "d" },
      { kind: "text", text: " <script>" },
    ]);
  });

  it("leaves unmatched markers as text", () => {
    expect(parseInline("2 * 3 = 6 and **open")).toEqual([{ kind: "text", text: "2 * 3 = 6 and **open" }]);
  });
});
