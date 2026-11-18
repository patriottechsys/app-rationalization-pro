// A minimal markdown subset for advisor replies: headings, bullet and numbered lists, paragraphs,
// **bold**, *italic* and `code`. Parsed to plain data and rendered as React text (no raw HTML).

export type Block = { kind: "p"; text: string } | { kind: "h"; text: string } | { kind: "ul"; items: string[] } | { kind: "ol"; items: string[] };
export type Inline = { kind: "text" | "b" | "i" | "code"; text: string };

export function parseBlocks(src: string): Block[] {
  const out: Block[] = [];
  let paragraphOpen = false;
  for (const raw of src.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const last = out.at(-1);
    let m: RegExpExecArray | null;
    if (!line || /^([-*_])\1{2,}$/.test(line)) {
      paragraphOpen = false;
    } else if ((m = /^#{1,6}\s+(.*)$/.exec(line))) {
      out.push({ kind: "h", text: m[1] });
      paragraphOpen = false;
    } else if ((m = /^[-*•]\s+(.*)$/.exec(line))) {
      if (last?.kind === "ul") last.items.push(m[1]);
      else out.push({ kind: "ul", items: [m[1]] });
      paragraphOpen = false;
    } else if ((m = /^\d+[.)]\s+(.*)$/.exec(line))) {
      if (last?.kind === "ol") last.items.push(m[1]);
      else out.push({ kind: "ol", items: [m[1]] });
      paragraphOpen = false;
    } else if (paragraphOpen && last?.kind === "p") {
      last.text += `\n${line}`;
    } else {
      out.push({ kind: "p", text: line });
      paragraphOpen = true;
    }
  }
  return out;
}

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;

export function parseInline(s: string): Inline[] {
  // split() with a capture group puts the matches at odd indexes.
  return s
    .split(INLINE)
    .map((part, i): Inline => {
      if (i % 2 === 0) return { kind: "text", text: part };
      if (part.startsWith("**")) return { kind: "b", text: part.slice(2, -2) };
      if (part.startsWith("`")) return { kind: "code", text: part.slice(1, -1) };
      return { kind: "i", text: part.slice(1, -1) };
    })
    .filter((t) => t.text);
}
