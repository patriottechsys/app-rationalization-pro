"use client";

import { useMemo, useState } from "react";
import { ReferenceLine, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/charts/chart";
import { timeChartConfig } from "@/components/charts/time-config";
import type { Application } from "@/lib/api-types";
import type { Dependency } from "@/lib/queries/dependencies";
import { formatMoney } from "@/lib/portfolio";

type Node = { x: number; y: number; app: Application; label: string; uses: number; usedBy: number; fill: string };

type Dot = { cx?: number; cy?: number; payload?: Node };

const WIDTH: Record<string, number> = { critical: 2.5, strong: 2, medium: 1.5, weak: 1 };
const R = 11;

// shortcut: circular layout instead of a force-directed one (no graph library installed); fine up to ~40 apps.
/** Applications on a ring, coloured by TIME category; arrows point from an app to what it depends on. Hover a node to isolate its links. */
export function DependencyGraph({ apps, deps }: { apps: Application[]; deps: Dependency[] }) {
  const [hover, setHover] = useState<string | null>(null);

  const nodes = useMemo<Node[]>(
    () =>
      apps.map((app, i) => {
        const t = (2 * Math.PI * i) / apps.length - Math.PI / 2;
        return {
          x: Math.cos(t),
          y: -Math.sin(t),
          app,
          label: app.name.length > 20 ? `${app.name.slice(0, 19)}…` : app.name,
          uses: deps.filter((d) => d.source_app_id === app.id).length,
          usedBy: deps.filter((d) => d.target_app_id === app.id).length,
          fill: app.time_category ? `var(--color-${app.time_category})` : "var(--color-text-secondary)",
        };
      }),
    [apps, deps],
  );
  const at = new Map(nodes.map((n) => [n.app.id, n]));

  return (
    <ChartContainer config={timeChartConfig} className="aspect-4/3 w-full">
      <ScatterChart margin={{ top: 28, right: 116, bottom: 28, left: 116 }}>
        <XAxis type="number" dataKey="x" domain={[-1.1, 1.1]} hide />
        <YAxis type="number" dataKey="y" domain={[-1.1, 1.1]} hide />
        {deps.map((d) => {
          const s = at.get(d.source_app_id), t = at.get(d.target_app_id);
          if (!s || !t) return null;
          const lit = !hover || hover === s.app.id || hover === t.app.id;
          return (
            <ReferenceLine
              key={d.id}
              segment={[{ x: s.x, y: s.y }, { x: t.x, y: t.y }]}
              ifOverflow="visible"
              shape={(p: { x1: number; y1: number; x2: number; y2: number }) => <Edge {...p} strength={d.strength ?? "medium"} lit={lit} />}
            />
          );
        })}
        <ChartTooltip cursor={false} content={<NodeTooltip />} />
        <Scatter
          data={nodes}
          isAnimationActive={false}
          onMouseEnter={(p) => setHover((p.payload as Node).app.id)}
          onMouseLeave={() => setHover(null)}
          shape={(p: Dot) => (
            <g opacity={!hover || hover === p.payload?.app.id ? 1 : 0.45}>
              <circle cx={p.cx} cy={p.cy} r={R} fill={p.payload?.fill} />
              <NodeLabel {...p} />
            </g>
          )}
          activeShape={(p: Dot) => (
            <g>
              <circle cx={p.cx} cy={p.cy} r={R + 3} fill={p.payload?.fill} stroke="var(--color-text-primary)" strokeWidth={2} />
              <NodeLabel {...p} bold />
            </g>
          )}
        />
      </ScatterChart>
    </ChartContainer>
  );
}

// Labels sit outside the ring, away from the edges that run through the middle.
function NodeLabel({ cx = 0, cy = 0, payload, bold }: Dot & { bold?: boolean }) {
  if (!payload) return null;
  const { x, y } = payload;
  const anchor = x > 0.2 ? "start" : x < -0.2 ? "end" : "middle";
  return (
    <text x={cx + x * (R + 8)} y={cy - y * (R + 8)} dy={y > 0.2 ? -2 : y < -0.2 ? 12 : 4} textAnchor={anchor} className={bold ? "fill-primary text-xs font-semibold" : "fill-primary text-xs"}>
      {payload.label}
    </text>
  );
}

function Edge({ x1, y1, x2, y2, strength, lit }: { x1: number; y1: number; x2: number; y2: number; strength: string; lit: boolean }) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  // Stop at the target node's rim, then draw an 8px arrowhead.
  const tx = x2 - ux * (R + 2), ty = y2 - uy * (R + 2);
  const bx = tx - ux * 8, by = ty - uy * 8;
  const colour = strength === "critical" ? "var(--color-error)" : "var(--color-text-primary)";
  return (
    <g opacity={lit ? 0.75 : 0.1} className="transition-opacity">
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={colour} strokeWidth={WIDTH[strength] ?? 1.5} strokeDasharray={strength === "weak" ? "4 4" : undefined} />
      <path d={`M${tx},${ty}L${bx - uy * 4},${by + ux * 4}L${bx + uy * 4},${by - ux * 4}Z`} fill={colour} />
    </g>
  );
}

function NodeTooltip({ active, payload }: { active?: boolean; payload?: { payload: Node }[] }) {
  const n = active ? payload?.[0]?.payload : undefined;
  if (!n) return null;
  return (
    <div className="grid min-w-48 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <i className="size-2 rounded-full" style={{ background: n.fill }} />
        {n.app.name}
      </p>
      <p className="text-secondary">{[n.app.time_category ?? "Not analyzed", n.app.category].filter(Boolean).join(" · ")}</p>
      <p className="font-display text-base">{formatMoney(n.app.cost)}</p>
      <p className="text-secondary">Depends on {n.uses} · used by {n.usedBy}</p>
    </div>
  );
}
