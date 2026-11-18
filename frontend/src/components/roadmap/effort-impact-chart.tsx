"use client";

import { CartesianGrid, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { HIGH_IMPACT_MIN, QUICK_EFFORT_MAX, type Roadmap } from "@/lib/queries/roadmap";
import { formatMoney } from "@/lib/portfolio";

type Point = Roadmap["effort_impact_matrix"][number] & { z: number };

const config = { action: { label: "Action", color: "var(--color-accent)" } } satisfies ChartConfig;
const quadrantLabel = { className: "fill-secondary text-xs", fontSize: 11 };

/** Effort (x) against impact (y), dot area by estimated savings; dashed lines are the engine's quadrant cut-offs. */
export function EffortImpactChart({ points }: { points: Roadmap["effort_impact_matrix"] }) {
  const data: Point[] = points.map((p) => ({ ...p, z: Math.max(p.estimated_savings, 1) }));
  return (
    <ChartContainer config={config} className="aspect-square w-full sm:aspect-[4/3]">
      <ScatterChart margin={{ top: 12, right: 16, bottom: 12, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <ReferenceArea x1={0} x2={QUICK_EFFORT_MAX} y1={HIGH_IMPACT_MIN} y2={100} fill="var(--color-accent)" fillOpacity={0.06} label={{ value: "Quick wins", position: "insideTopLeft", ...quadrantLabel }} />
        <ReferenceArea x1={QUICK_EFFORT_MAX} x2={100} y1={HIGH_IMPACT_MIN} y2={100} fillOpacity={0} label={{ value: "Strategic", position: "insideTopRight", ...quadrantLabel }} />
        <ReferenceArea x1={0} x2={QUICK_EFFORT_MAX} y1={0} y2={HIGH_IMPACT_MIN} fillOpacity={0} label={{ value: "Low priority", position: "insideBottomLeft", ...quadrantLabel }} />
        <ReferenceArea x1={QUICK_EFFORT_MAX} x2={100} y1={0} y2={HIGH_IMPACT_MIN} fillOpacity={0} label={{ value: "Reconsider", position: "insideBottomRight", ...quadrantLabel }} />
        <XAxis type="number" dataKey="effort" name="Effort" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickLine={false} axisLine={false}
          label={{ value: "Effort", position: "insideBottom", offset: -6, className: "fill-secondary text-xs" }} />
        <YAxis type="number" dataKey="impact" name="Impact" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickLine={false} axisLine={false} width={52}
          label={{ value: "Impact", angle: -90, position: "insideLeft", offset: 4, className: "fill-secondary text-xs" }} />
        <ZAxis type="number" dataKey="z" range={[80, 700]} />
        <ReferenceLine x={QUICK_EFFORT_MAX} stroke="var(--color-text-primary)" strokeOpacity={0.35} strokeDasharray="4 4" />
        <ReferenceLine y={HIGH_IMPACT_MIN} stroke="var(--color-text-primary)" strokeOpacity={0.35} strokeDasharray="4 4" />
        <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<PointTooltip />} />
        <Scatter data={data} fill="var(--color-action)" fillOpacity={0.75} stroke="var(--color-background-surface)" strokeWidth={1.5}
          activeShape={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 2 }} />
      </ScatterChart>
    </ChartContainer>
  );
}

function PointTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  const p = active ? payload?.[0]?.payload : undefined;
  if (!p) return null;
  return (
    <div className="grid min-w-52 gap-1.5 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{p.app_name}</p>
      <p className="capitalize text-secondary">{p.action_type} · {p.quadrant}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-secondary">
        <dt>Effort</dt><dd className="text-right font-medium text-primary tabular-nums">{p.effort.toFixed(0)}</dd>
        <dt>Impact</dt><dd className="text-right font-medium text-primary tabular-nums">{p.impact.toFixed(0)}</dd>
        <dt>Priority</dt><dd className="text-right font-medium text-primary tabular-nums">{p.priority_score.toFixed(1)}</dd>
        <dt>Savings a year</dt><dd className="text-right font-medium text-primary tabular-nums">{formatMoney(p.estimated_savings)}</dd>
      </dl>
    </div>
  );
}
