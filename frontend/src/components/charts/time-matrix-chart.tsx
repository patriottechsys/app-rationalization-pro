"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/charts/chart";
import { timeChartConfig } from "@/components/charts/time-config";
import type { Application, TimeCategory } from "@/lib/api-types";
import { formatMoney, TIME_CATEGORIES, TIME_THRESHOLD, TIME_VERBS } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";

type Point = { x: number; y: number; z: number; app: Application };

// Matches the engine's default for each quadrant (src/rationalization/time_framework.py).
// The axes are centred on the threshold, so the four quadrants are always the same size.
const quadrants = (lo: number, hi: number): { category: TimeCategory; x: [number, number]; y: [number, number] }[] => [
  { category: "Invest", x: [TIME_THRESHOLD, hi], y: [TIME_THRESHOLD, hi] },
  { category: "Tolerate", x: [TIME_THRESHOLD, hi], y: [lo, TIME_THRESHOLD] },
  { category: "Migrate", x: [lo, TIME_THRESHOLD], y: [TIME_THRESHOLD, hi] },
  { category: "Eliminate", x: [lo, TIME_THRESHOLD], y: [lo, TIME_THRESHOLD] },
];

/** Large, faint label centred in a quadrant: the plain verb, then the TIME category. */
function QuadrantLabel({ category, viewBox }: { category: TimeCategory; viewBox?: { x?: number; y?: number; width?: number; height?: number } }) {
  if (!viewBox?.width || !viewBox.height) return null;
  const cx = (viewBox.x ?? 0) + viewBox.width / 2, cy = (viewBox.y ?? 0) + viewBox.height / 2;
  const color = `var(--${category.toLowerCase()})`;
  return (
    <g pointerEvents="none" opacity={0.42}>
      <text x={cx} y={cy - 4} textAnchor="middle" fill={color} className="font-display" fontSize={22} fontWeight={700} letterSpacing="-0.02em">
        {TIME_VERBS[category]}
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" fill={color} fontSize={12} fontWeight={600} letterSpacing="0.08em">
        {category.toUpperCase()}
      </text>
    </g>
  );
}

/** Business value (x) against technical quality (y); dot area by annual cost; hover for details. */
export function TimeMatrixChart({ apps, onSelect, className }: { apps: Application[]; onSelect?: (app: Application) => void; className?: string }) {
  const [visible, setVisible] = useState<TimeCategory[]>([...TIME_CATEGORIES]);

  const series = useMemo(() => {
    const by = Object.fromEntries(TIME_CATEGORIES.map((c) => [c, [] as Point[]])) as Record<TimeCategory, Point[]>;
    for (const a of apps) {
      if (!a.time_category || a.time_bv_score == null || a.time_tq_score == null) continue;
      by[a.time_category].push({ x: a.time_bv_score, y: a.time_tq_score, z: Math.max(a.cost, 1), app: a });
    }
    return by;
  }, [apps]);

  // Symmetric range around the threshold: at least 4 either side (2 to 10), wider if a score is further out,
  // plus a little padding so dots on the edge are not clipped.
  const [lo, hi] = useMemo(() => {
    const all = Object.values(series).flat().flatMap((p) => [p.x, p.y]);
    const reach = Math.max(4, ...all.map((v) => Math.abs(v - TIME_THRESHOLD)));
    const r = Math.ceil((reach + 0.4) * 2) / 2;
    return [TIME_THRESHOLD - r, TIME_THRESHOLD + r];
  }, [series]);
  const ticks = useMemo(() => [0, 2, 4, 6, 8, 10].filter((t) => t >= lo && t <= hi), [lo, hi]);

  return (
    <div className={className}>
      <ChartContainer config={timeChartConfig} className="aspect-16/10 w-full">
        <ScatterChart margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          {/* Quadrant watermarks: the usual call in each corner of the matrix */}
          {quadrants(lo, hi).map((q) => (
            <ReferenceArea
              key={q.category}
              x1={q.x[0]} x2={q.x[1]} y1={q.y[0]} y2={q.y[1]}
              fill={`var(--${q.category.toLowerCase()})`}
              fillOpacity={0.05}
              strokeOpacity={0}
              label={<QuadrantLabel category={q.category} />}
            />
          ))}
          <XAxis type="number" dataKey="x" name="Business value" domain={[lo, hi]} ticks={ticks} allowDataOverflow tickLine={false} axisLine={false}
            label={{ value: "Business value", position: "insideBottom", offset: -4, className: "fill-secondary text-xs" }} />
          <YAxis type="number" dataKey="y" name="Technical quality" domain={[lo, hi]} ticks={ticks} allowDataOverflow tickLine={false} axisLine={false} width={36}
            label={{ value: "Technical quality", angle: -90, position: "insideLeft", offset: 12, className: "fill-secondary text-xs" }} />
          <ZAxis type="number" dataKey="z" range={[60, 900]} />
          <ReferenceLine x={TIME_THRESHOLD} stroke="var(--color-text-primary)" strokeOpacity={0.35} strokeDasharray="4 4" />
          <ReferenceLine y={TIME_THRESHOLD} stroke="var(--color-text-primary)" strokeOpacity={0.35} strokeDasharray="4 4" />
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<MatrixTooltip />} />
          {TIME_CATEGORIES.filter((c) => visible.includes(c)).map((c) => (
            <Scatter
              key={c}
              name={c}
              data={series[c]}
              fill={`var(--color-${c})`}
              fillOpacity={0.75}
              stroke="var(--color-background-surface)"
              strokeWidth={1.5}
              activeShape={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 2 }}
              className={cn(onSelect && "cursor-pointer")}
              onClick={onSelect ? (p: { payload?: Point }) => p.payload && onSelect(p.payload.app) : undefined}
            />
          ))}
        </ScatterChart>
      </ChartContainer>
      <VStack gap={3} paddingBlockStart={3}>
        <ToggleButtonGroup
          type="multiple"
          size="sm"
          value={visible}
          onChange={(v) => setVisible(v as TimeCategory[])}
          label="Show or hide TIME categories"
        >
          {TIME_CATEGORIES.map((c) => (
            <ToggleButton
              key={c}
              value={c}
              label={c}
              isDisabled={series[c].length === 0}
              icon={<i aria-hidden className="size-2 rounded-full" style={{ background: `var(--${c.toLowerCase()})` }} />}
            >
              {c} <Text type="inherit" color="secondary">{series[c].length}</Text>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Text as="p" size="xsm" color="secondary">
          Each corner shows the usual call. Business-critical, insecure or duplicate apps can land in a different category.
        </Text>
      </VStack>
    </div>
  );
}

function MatrixTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  const p = active ? payload?.[0]?.payload : undefined;
  if (!p) return null;
  const c = p.app.time_category as TimeCategory;
  return (
    <div className="grid min-w-52 gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{p.app.name}</p>
      <p className="flex items-center gap-1.5">
        <i className="size-2 rounded-full" style={{ background: `var(--${c.toLowerCase()})` }} />
        {c} · {TIME_VERBS[c]}
      </p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-secondary">
        <dt>Business value</dt><dd className="text-right font-medium text-primary tabular-nums">{p.x.toFixed(1)}</dd>
        <dt>Technical quality</dt><dd className="text-right font-medium text-primary tabular-nums">{p.y.toFixed(1)}</dd>
        <dt>Annual cost</dt><dd className="text-right font-medium text-primary tabular-nums">{formatMoney(p.app.cost)}</dd>
      </dl>
    </div>
  );
}
