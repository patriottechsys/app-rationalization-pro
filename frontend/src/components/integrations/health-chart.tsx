"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/charts/chart";
import { healthConfig } from "@/components/integrations/health";
import { HEALTH_STATUSES, type HealthStatus, type Integration } from "@/lib/queries/integrations";

type Row = { status: HealthStatus; label: string; count: number; share: number; avg: number; fill: string };

/** Integrations per health status; hover a bar for the share and average health score. */
export function HealthChart({ integrations }: { integrations: Integration[] }) {
  const data: Row[] = HEALTH_STATUSES.map((status) => {
    const xs = integrations.filter((i) => i.health_status === status);
    return {
      status,
      label: healthConfig[status].label,
      count: xs.length,
      share: xs.length / (integrations.length || 1),
      avg: xs.length ? xs.reduce((s, i) => s + (i.health_score ?? 0), 0) / xs.length : 0,
      fill: `var(--color-${status})`,
    };
  });

  return (
    <ChartContainer config={healthConfig} className="aspect-16/7 w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 40 }} barCategoryGap={10}>
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={80} />
        <XAxis type="number" dataKey="count" hide allowDecimals={false} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<HealthTooltip />} />
        <Bar dataKey="count" radius={6} maxBarSize={40} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="count" position="right" offset={10} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function HealthTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <i className="size-2 rounded-full" style={{ background: healthConfig[r.status].color }} />
        {r.label}
      </p>
      <p className="font-display text-base">{r.count} {r.count === 1 ? "integration" : "integrations"}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of all{r.count ? ` · average score ${Math.round(r.avg)}` : ""}</p>
    </div>
  );
}
