"use client";

import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";
import { OPPORTUNITY, type Cluster } from "@/lib/queries/clustering";
import { formatMoney } from "@/lib/portfolio";

const config = { application_count: { label: "Applications", color: "var(--color-accent)" } } satisfies ChartConfig;
type Row = Cluster & { tick: string };

/** Applications per cluster; consolidation opportunities are solid, the rest muted. Hover for savings and the action. */
export function ClusterChart({ clusters, onSelect }: { clusters: Cluster[]; onSelect: (c: Cluster) => void }) {
  const data: Row[] = clusters.map((c) => ({ ...c, tick: `Cluster ${c.cluster_id + 1}` }));
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: Math.max(160, data.length * 44) }}>
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 40 }} barCategoryGap={8}>
        <YAxis dataKey="tick" type="category" tickLine={false} axisLine={false} width={76} />
        <XAxis type="number" dataKey="application_count" hide allowDecimals={false} />
        <ChartTooltip cursor={{ fill: "var(--color-background-muted)", radius: 6 }} content={<ClusterTooltip />} />
        <Bar
          dataKey="application_count"
          radius={6}
          className="cursor-pointer"
          onClick={(d) => onSelect(d.payload as Row)}
          activeBar={{ stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}
        >
          {data.map((c) => (
            <Cell key={c.cluster_id} fill="var(--color-application_count)" fillOpacity={c.consolidation_potential >= OPPORTUNITY ? 0.95 : 0.4} />
          ))}
          <LabelList dataKey="application_count" position="right" offset={10} className="fill-primary text-sm font-semibold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function ClusterTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const c = active ? payload?.[0]?.payload : undefined;
  if (!c) return null;
  return (
    <div className="grid max-w-64 min-w-48 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="text-sm font-semibold">{c.tick} · {c.name}</p>
      <p className="font-display text-base">{c.application_count} {c.application_count === 1 ? "app" : "apps"} · {formatMoney(c.estimated_savings)}</p>
      <p className="text-secondary">{Math.round(c.consolidation_potential * 100)}% consolidation potential · cohesion {c.cohesion_score.toFixed(2)}</p>
      <p>{c.primary_action}</p>
    </div>
  );
}
