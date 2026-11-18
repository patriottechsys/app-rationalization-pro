"use client";

import { useState } from "react";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";

type Item = { q: string; a: string };

const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Astryx CollapsibleGroup where answers also open on hover (mouse/trackpad).
 * Click, tap and keyboard behave as a normal accordion; a click pins the answer open.
 */
export function HoverAccordion({ items }: { items: readonly Item[] }) {
  const [pinned, setPinned] = useState<string[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const open = hovered && !pinned.includes(hovered) ? [...pinned, hovered] : pinned;

  return (
    <CollapsibleGroup
      type="multiple"
      hasDividers
      density="spacious"
      value={open}
      onChange={(value) => {
        const next = [value].flat();
        const toggled = open.find((v) => !next.includes(v)) ?? next.find((v) => !open.includes(v));
        if (!toggled) return;
        // A click on an answer that is open only because of hover pins it; a click on a pinned answer unpins and closes it.
        if (pinned.includes(toggled)) {
          setPinned(pinned.filter((v) => v !== toggled));
          if (hovered === toggled) setHovered(null);
        } else {
          setPinned([...pinned, toggled]);
        }
      }}
      className="max-w-3xl border-y"
    >
      {items.map((f) => (
        <Collapsible
          key={f.q}
          value={f.q}
          trigger={<span className="block py-2 text-lg font-medium">{f.q}</span>}
          onMouseEnter={() => canHover() && setHovered(f.q)}
          onMouseLeave={() => canHover() && setHovered((h) => (h === f.q ? null : h))}
        >
          <p className="text-base leading-relaxed text-secondary">{f.a}</p>
        </Collapsible>
      ))}
    </CollapsibleGroup>
  );
}
