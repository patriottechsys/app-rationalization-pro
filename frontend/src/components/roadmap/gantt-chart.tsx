"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/charts/chart";

export type GanttRow = { label: string; start: string; end: string; dim?: boolean; tooltip: React.ReactNode };

const DAY = 86_400_000;
const config = { span: { label: "Duration", color: "var(--color-accent)" } } satisfies ChartConfig;

/** Bars from start to end date on one time axis (a stacked transparent offset bar does the positioning). */
export function GanttChart({ rows }: { rows: GanttRow[] }) {
  const t0 = Math.min(...rows.map((r) => Date.parse(r.start)));
  const t1 = Math.max(...rows.map((r) => Date.parse(r.end)));
  // Short plans tick by day, long ones by month.
  const tick = (ms: number) => new Date(ms).toLocaleDateString("en-US", t1 - t0 < 180 * DAY ? { month: "short", day: "numeric" } : { month: "short", year: "numeric" });
  const data = rows.map((row) => {
    const s = Date.parse(row.start), e = Date.parse(row.end);
    return { label: row.label, offset: (s - t0) / DAY, span: Math.max(1, (e - s) / DAY), row };
  });

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * 48 + 40 }}>
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 16 }} barCategoryGap={10}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={180} />
        <XAxis type="number" domain={[0, "dataMax"]} tickLine={false} axisLine={false} tickFormatter={(d: number) => tick(t0 + d * DAY)} />
        <ChartTooltip
          cursor={{ fill: "var(--color-background-muted)", radius: 6 }}
          content={({ active, payload }) => {
            const p = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
            return p ? <div className="grid min-w-52 gap-1 rounded-lg border bg-surface px-3 py-2.5 text-xs shadow-md">{p.row.tooltip}</div> : null;
          }}
        />
        <Bar dataKey="offset" stackId="t" maxBarSize={28} fill="transparent" activeBar={false} isAnimationActive={false} />
        <Bar dataKey="span" stackId="t" radius={6} maxBarSize={28} fill="var(--color-span)" activeBar={{ fillOpacity: 1, stroke: "var(--color-text-primary)", strokeWidth: 1.5 }}>
          {data.map((d) => <Cell key={d.label} fillOpacity={d.row.dim ? 0.3 : 0.85} />)}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
