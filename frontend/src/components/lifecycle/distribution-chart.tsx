"use client";

import { Bar, BarChart, LabelList, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";

export type DistributionRow = { key: string; label: string; count: number; fill: string; apps: string[] };

/** Applications per stage or health status, in order; hover a column for the share and which apps sit there. */
export function DistributionChart({ rows, config }: { rows: DistributionRow[]; config: ChartConfig }) {
  const total = rows.reduce((s, r) => s + r.count, 0) || 1;
  return (
    <ChartContainer config={config} className="aspect-16/8 w-full">
      <BarChart data={rows.map((r) => ({ ...r, share: r.count / total }))} margin={{ top: 24, left: 4, right: 4 }}>
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tickMargin={8} className="text-xs" />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<DistributionTooltip />} />
        <Bar dataKey="count" radius={6} fillOpacity={0.85} activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          <LabelList dataKey="count" position="top" offset={8} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function DistributionTooltip({ active, payload }: { active?: boolean; payload?: { payload: DistributionRow & { share: number } }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid max-w-60 min-w-44 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <i className="size-2 rounded-full" style={{ background: r.fill }} />
        {r.label}
      </p>
      <p className="font-display text-base">{r.count} {r.count === 1 ? "app" : "apps"} <span className="text-xs text-secondary">· {Math.round(r.share * 100)}%</span></p>
      {r.apps.length > 0 && <p className="text-secondary">{r.apps.slice(0, 4).join(", ")}{r.apps.length > 4 ? ` and ${r.apps.length - 4} more` : ""}</p>}
    </div>
  );
}
