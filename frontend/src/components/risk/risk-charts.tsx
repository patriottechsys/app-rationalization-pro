"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { severityVar, toSeverity } from "@/components/risk/severity";
import type { RiskPoint } from "@/lib/queries/risk";
import { formatMoney } from "@/lib/portfolio";

type Row = { key: string; label: string; count: number; share: number; fill: string };

/** Count of applications per level (risk level or mitigation priority). Hover a bar for the share. */
export function DistributionChart({ levels, counts }: { levels: string[]; counts: Record<string, number> }) {
  const total = levels.reduce((s, l) => s + (counts[l] ?? 0), 0) || 1;
  const config = Object.fromEntries(levels.map((l) => [l, { label: l, color: severityVar(toSeverity(l)) }])) satisfies ChartConfig;
  const data: Row[] = levels.map((l) => ({ key: l, label: l, count: counts[l] ?? 0, share: (counts[l] ?? 0) / total, fill: `var(--color-${l})` }));
  return (
    <ChartContainer config={config} className="aspect-4/3 w-full">
      <BarChart data={data} margin={{ top: 24, left: 4, right: 4 }}>
        <XAxis dataKey="label" tickLine={false} axisLine={false} className="capitalize" tickFormatter={(v: string) => v[0].toUpperCase() + v.slice(1)} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<CountTooltip />} />
        <Bar dataKey="count" radius={6} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="count" position="top" offset={8} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function CountTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-40 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold capitalize">
        <i className="size-2 rounded-full" style={{ background: r.fill }} />
        {r.label}
      </p>
      <p className="font-display text-base">{r.count} {r.count === 1 ? "application" : "applications"}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of the portfolio</p>
    </div>
  );
}

const PRIORITIES = ["urgent", "high", "medium", "low"] as const;
const scatterConfig = Object.fromEntries(
  PRIORITIES.map((p) => [p, { label: `${p[0].toUpperCase()}${p.slice(1)} priority`, color: severityVar(toSeverity(p)) }]),
) satisfies ChartConfig;

/** Business value against composite risk; bubble size is annual cost, colour is mitigation priority. */
export function RiskScatter({ points, onSelect }: { points: RiskPoint[]; onSelect: (appName: string) => void }) {
  return (
    <ChartContainer config={scatterConfig} className="aspect-16/10 w-full">
      <ScatterChart margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" dataKey="business_value" name="Business value" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tickLine={false} axisLine={false}
          label={{ value: "Business value", position: "insideBottom", offset: -4, className: "fill-secondary text-xs" }} />
        <YAxis type="number" dataKey="composite_risk" name="Risk" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} width={36} />
        <ZAxis type="number" dataKey="cost" range={[60, 700]} />
        <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<PointTooltip />} />
        {PRIORITIES.map((p) => (
          <Scatter
            key={p}
            name={p}
            data={points.filter((d) => d.mitigation_priority === p)}
            fill={`var(--color-${p})`}
            fillOpacity={0.75}
            stroke="var(--color-background-surface)"
            strokeWidth={1.5}
            activeShape={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 2 }}
            className="cursor-pointer"
            onClick={(d: { payload?: RiskPoint }) => d.payload && onSelect(d.payload.app_name)}
          />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </ScatterChart>
    </ChartContainer>
  );
}

function PointTooltip({ active, payload }: { active?: boolean; payload?: { payload: RiskPoint }[] }) {
  const p = active ? payload?.[0]?.payload : undefined;
  if (!p) return null;
  return (
    <div className="grid min-w-52 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{p.app_name}</p>
      <p className="font-display text-base">Risk {p.composite_risk.toFixed(1)}</p>
      <p className="text-secondary">Business value {p.business_value} · {formatMoney(p.cost)} a year</p>
      <p className="flex items-center gap-1.5 capitalize">
        <i className="size-2 rounded-full" style={{ background: severityVar(toSeverity(p.mitigation_priority)) }} />
        {p.risk_level} risk · {p.mitigation_priority} priority
      </p>
      <p className="text-secondary">Click for the mitigation plan</p>
    </div>
  );
}
