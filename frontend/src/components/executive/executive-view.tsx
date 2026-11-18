"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDownRightIcon, ArrowUpRightIcon, LightbulbIcon, PiggyBankIcon, PrinterIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { portfolioQuery } from "@/lib/queries";
import { executiveQuery, type Trend } from "@/lib/queries/executive";
import { formatMoney, formatMoneyShort } from "@/lib/portfolio";
import type { TrendFormat } from "@/components/executive/charts";

// Recharts is heavy: load the charts after the page shell, with skeletons in their place.
const CostByCategoryChart = dynamic(() => import("@/components/executive/charts").then((m) => m.CostByCategoryChart), {
  ssr: false,
  loading: () => <Skeleton height="18rem" />,
});
const InvestmentChart = dynamic(() => import("@/components/executive/charts").then((m) => m.InvestmentChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-video" />,
});
const TrendChart = dynamic(() => import("@/components/executive/charts").then((m) => m.TrendChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-16/7" />,
});

const TRENDS = { cost: ["Cost", "money"], health: ["Health", "percent"], risk: ["Risk", "percent"] } as const satisfies Record<string, [string, TrendFormat]>;
type TrendKey = keyof typeof TRENDS;

export function ExecutiveView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: d } = useSuspenseQuery(executiveQuery(id));
  const [trendKey, setTrendKey] = useState<TrendKey>("cost");
  const [watch, setWatch] = useState("cost");
  const { scorecard: sc, summary: s } = d;
  const trends: Partial<Record<TrendKey, Trend>> = { cost: d.cost_trend, health: d.health_trend, risk: d.risk_trend };
  const trend = trends[trendKey];
  const dims = [
    ["Cost efficiency", sc.cost_efficiency],
    ["Technical health", sc.technical_health],
    ["Business alignment", sc.business_alignment],
    ["Security posture", sc.security_posture],
    ["Operational stability", sc.operational_stability],
    ["Innovation readiness", sc.innovation_readiness],
  ] as const;
  const weak = sc.overall_status === "critical" || sc.overall_status === "poor";

  return (
    <>
      <PageHeader
        title="Executive summary"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Executive summary" }]}
        lede={`As of ${new Date(d.generated_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
        actions={<Button icon={<PrinterIcon />} label="Print" onClick={() => window.print()} />}
      />

      <VStack className="gap-section">
        <Card padding={0}>
          <div className="grid lg:grid-cols-3 lg:divide-x">
            <VStack gap={4} padding={6}>
              <dl><Stat size="xl" value={sc.overall_score} label="Health score of 100" /></dl>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Token size="sm" color={weak ? "red" : "gray"} label={sc.overall_status.replace(/_/g, " ")} className="capitalize" />
                <Text type="supporting">Benchmark {sc.industry_benchmark}</Text>
              </HStack>
            </VStack>
            <div className="grid content-center gap-x-10 gap-y-5 border-t p-6 sm:grid-cols-2 lg:col-span-2 lg:border-t-0">
              {dims.map(([label, v]) => (
                <ProgressBar key={label} label={label} value={v} hasValueLabel formatValueLabel={(x) => `${x.toFixed(0)}%`} />
              ))}
            </div>
          </div>
          <dl className="grid grid-cols-2 border-t lg:grid-cols-4 lg:divide-x">
            <Stat className="p-6" size="sm" value={s.total_applications} label="Applications" />
            <Stat className="p-6" size="sm" value={s.total_annual_cost} format="money" label="Annual spend" />
            <Stat className="p-6" size="sm" value={s.potential_savings} format="money" label="Potential savings" />
            <Stat className="p-6" size="sm" value={s.projected_roi} format="percent" label="Projected ROI" />
          </dl>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Spend by category" description={`${Object.keys(d.cost_by_category).length} categories · ${formatMoneyShort(s.total_annual_cost)}`}>
            <CostByCategoryChart data={d.cost_by_category} />
          </Panel>
          <Panel title="Investment mix" description={d.investment.is_balanced ? "Balanced against the recommended mix" : d.investment.rebalancing_needed}>
            <InvestmentChart investment={d.investment} />
          </Panel>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Panel
            className="lg:col-span-3"
            title="Trend"
            description={trend && (
              <HStack gap={1.5} vAlign="center">
                {trend.period_change >= 0 ? <ArrowUpRightIcon aria-hidden /> : <ArrowDownRightIcon aria-hidden />}
                {trend.period_change > 0 ? "+" : ""}{trend.period_change.toFixed(1)}% · {trend.trend_direction.replace(/_/g, " ")} · {Math.round(trend.forecast_confidence * 100)}% forecast confidence
              </HStack>
            )}
            action={
              <SegmentedControl size="sm" value={trendKey} onChange={(v) => setTrendKey(v as TrendKey)} label="Trend metric">
                {(Object.keys(TRENDS) as TrendKey[]).map((k) => <SegmentedControlItem key={k} value={k} label={TRENDS[k][0]} isDisabled={!trends[k]} />)}
              </SegmentedControl>
            }
          >
            {trend ? <TrendChart trend={trend} format={TRENDS[trendKey][1]} /> : <Text as="p" type="supporting" justify="center" className="py-12">No trend data yet.</Text>}
          </Panel>

          <Panel className="lg:col-span-2" title="Recommendations" description={`${d.recommendations.length} strategic actions`}>
            {d.recommendations.length === 0 ? (
              <EmptyState isCompact icon={<LightbulbIcon />} title="No recommendations" description="The portfolio has no strategic actions flagged." />
            ) : (
              <List hasDividers>
                {d.recommendations.slice(0, 4).map((r) => (
                  <ListItem
                    key={r.priority + r.title}
                    align="start"
                    startContent={<span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums">{r.priority}</span>}
                    label={<Text weight="medium">{r.title}</Text>}
                    description={
                      <VStack gap={1}>
                        <Text type="supporting">{r.description}</Text>
                        <Text type="supporting" size="xsm">
                          {r.impact} impact · {r.effort} effort · {r.timeline}
                          {r.estimated_savings > 0 && <> · <Text size="xsm" weight="semibold">{formatMoneyShort(r.estimated_savings)}</Text> saved</>}
                        </Text>
                      </VStack>
                    }
                  />
                ))}
              </List>
            )}
          </Panel>
        </div>

        <Panel
          title="Applications to watch"
          action={
            <TabList value={watch} onChange={setWatch}>
              <Tab value="cost" label="Highest cost" />
              <Tab value="risk" label="Highest risk" />
              <Tab value="savings" label="Savings" />
            </TabList>
          }
        >
          {watch === "cost" && <Ranked rows={s.top_cost_apps.map((a) => [a.app_id, a.app_name, formatMoney(a.annual_cost)])} head="Annual cost" />}
          {watch === "risk" && <Ranked rows={s.top_risk_apps.map((a) => [a.app_id, a.app_name, `${Math.round(a.risk_score * 100)}%`])} head="Risk" />}
          {watch === "savings" && (s.top_opportunities.length === 0 ? (
            <EmptyState icon={<PiggyBankIcon />} title="No quick savings" description="No application is both low value and cost-inefficient." />
          ) : (
            <Ranked rows={s.top_opportunities.map((a) => [a.app_id, a.app_name, formatMoney(a.potential_savings), a.action])} head="Savings" />
          ))}
        </Panel>
      </VStack>
    </>
  );
}

function Panel({ title, description, action, className, children }: { title: string; description?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <Card className={className}>
      <VStack gap={4}>
        <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
          <VStack gap={1}>
            <Heading level={2}>{title}</Heading>
            {description && <Text type="supporting" as="div">{description}</Text>}
          </VStack>
          {action}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

function Ranked({ rows, head }: { rows: [id: string, name: string, value: string, note?: string][]; head: string }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHeaderCell className="w-12">#</TableHeaderCell>
          <TableHeaderCell>Application</TableHeaderCell>
          <TableHeaderCell className="text-right">{head}</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow><TableCell colSpan={3} className="py-12 text-center"><Text type="supporting">No applications yet.</Text></TableCell></TableRow>
        ) : (
          rows.slice(0, 5).map(([id, name, value, note], i) => (
            <TableRow key={id}>
              <TableCell className="text-secondary tabular-nums">{i + 1}</TableCell>
              <TableCell>
                <Text weight="medium" display="block">{name}</Text>
                {note && <Text type="supporting" display="block">{note}</Text>}
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{value}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
