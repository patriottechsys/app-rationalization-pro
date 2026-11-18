"use client";

import { useState } from "react";
import { Label, Pie, PieChart, Sector, type PieSectorShapeProps } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/charts/chart";
import { timeChartConfig } from "@/components/charts/time-config";
import type { Application, TimeCategory } from "@/lib/api-types";
import { formatMoney, formatMoneyShort, TIME_CATEGORIES, TIME_VERBS } from "@/lib/portfolio";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { cn } from "@/lib/utils";

type Row = { category: TimeCategory; spend: number; apps: number; share: number; fill: string };

/** Annual spend per TIME category as a donut: hover a slice or a legend row to highlight it. */
export function SpendByTimeChart({ apps }: { apps: Application[] }) {
  const [active, setActive] = useState<number | undefined>(undefined);
  const total = apps.reduce((s, a) => s + a.cost, 0);
  const rows: Row[] = TIME_CATEGORIES.map((c) => {
    const xs = apps.filter((a) => a.time_category === c);
    const spend = xs.reduce((s, a) => s + a.cost, 0);
    return { category: c, spend, apps: xs.length, share: total ? spend / total : 0, fill: `var(--color-${c})` };
  });
  const slices = rows.filter((r) => r.spend > 0);
  const focus = active != null ? slices[active] : undefined;

  return (
    <Grid gap={6} align="center" className="sm:grid-cols-[11rem_minmax(0,1fr)]">
      <ChartContainer config={timeChartConfig} className="mx-auto aspect-square w-44">
        <PieChart>
          <ChartTooltip cursor={false} content={<SliceTooltip />} />
          <Pie
            data={slices}
            dataKey="spend"
            nameKey="category"
            innerRadius={54}
            outerRadius={76}
            paddingAngle={2}
            cornerRadius={4}
            strokeWidth={0}
            // Recharts 3: one shape renderer; grow the slice under the pointer or the hovered legend row.
            shape={({ outerRadius = 0, isActive, ...props }: PieSectorShapeProps, index: number) => (
              <Sector {...props} outerRadius={outerRadius + (isActive || index === active ? 6 : 0)} />
            )}
            onMouseEnter={(_, i) => setActive(i)}
            onMouseLeave={() => setActive(undefined)}
          >
            <Label
              content={({ viewBox }) =>
                viewBox && "cx" in viewBox ? (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 6} className="fill-primary font-display text-xl font-bold">
                      {formatMoneyShort(focus ? focus.spend : total)}
                    </tspan>
                    <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 14} className="fill-secondary text-xs">
                      {focus ? focus.category : "a year"}
                    </tspan>
                  </text>
                ) : null
              }
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      <List density="compact">
        {rows.map((r) => {
          const idx = slices.indexOf(r);
          const on = () => idx >= 0 && setActive(idx);
          const off = () => setActive(undefined);
          return (
            <ListItem
              key={r.category}
              isDisabled={idx < 0}
              onClick={on}
              onMouseEnter={on}
              onMouseLeave={off}
              onFocus={on}
              onBlur={off}
              className={cn("rounded-md transition-colors", idx >= 0 && active === idx && "bg-muted")}
              startContent={<i aria-hidden className="block size-2.5 rounded-full" style={{ background: `var(--${r.category.toLowerCase()})` }} />}
              label={<Text size="sm" weight="medium">{TIME_VERBS[r.category]}</Text>}
              description={`${r.category} · ${r.apps} ${r.apps === 1 ? "app" : "apps"}`}
              endContent={
                <VStack hAlign="end">
                  <Text hasTabularNumbers className="font-display text-base">{formatMoneyShort(r.spend)}</Text>
                  <Text size="xsm" color="secondary" hasTabularNumbers>{Math.round(r.share * 100)}%</Text>
                </VStack>
              }
            />
          );
        })}
      </List>
    </Grid>
  );
}

function SliceTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = active ? payload?.[0]?.payload : undefined;
  if (!r) return null;
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs shadow-md">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <i className="size-2 rounded-full" style={{ background: `var(--${r.category.toLowerCase()})` }} />
        {TIME_VERBS[r.category]} · {r.category}
      </p>
      <p className="font-display text-base">{formatMoney(r.spend)}</p>
      <p className="text-secondary">{Math.round(r.share * 100)}% of spend · {r.apps} {r.apps === 1 ? "app" : "apps"}</p>
    </div>
  );
}
