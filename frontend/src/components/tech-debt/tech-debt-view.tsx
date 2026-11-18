"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { keepPreviousData, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { SeverityBadge } from "@/components/risk/severity";
import { portfolioQuery } from "@/lib/queries";
import { debtRoadmapQuery, debtSummaryQuery, debtTrendsQuery, TREND_DAYS } from "@/lib/queries/tech-debt";
import { defaultRoadmapParams, roadmapParamsSchema, type RoadmapParams } from "@/lib/schemas/tech-debt";
import { formatMoney } from "@/lib/portfolio";

// Recharts is heavy: load the charts after the page shell, with skeletons in their place.
const CategoryChart = dynamic(() => import("@/components/tech-debt/tech-debt-charts").then((m) => m.CategoryChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[16/10]" />,
});
const GradeChart = dynamic(() => import("@/components/tech-debt/tech-debt-charts").then((m) => m.GradeChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[16/10]" />,
});
const TrendChart = dynamic(() => import("@/components/tech-debt/tech-debt-charts").then((m) => m.TrendChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-[16/6]" />,
});

const TABS = ["overview", "items", "roadmap", "trends"] as const;
const SEVERITIES = ["all", "critical", "high", "medium", "low"] as const;
type SeverityFilter = (typeof SEVERITIES)[number];
const label = (k: string) => (k[0].toUpperCase() + k.slice(1)).replace(/_/g, " ");
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export function TechDebtView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: s } = useSuspenseQuery(debtSummaryQuery(id));
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [tab, setTab] = useState<string>("overview");
  const items = s.top_priority_items.filter((i) => severity === "all" || i.severity === severity);

  return (
    <>
      <PageHeader
        title="Tech debt"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Tech debt" }]}
        lede={`${s.total_apps} applications assessed · trend ${s.trend}`}
      />

      <VStack gap={6}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
            <div className="flex flex-col gap-2 p-6">
              <dt className="order-2 text-label opacity-80">Portfolio grade</dt>
              <dd className="order-1 font-display text-stat">{s.portfolio_grade}</dd>
              <dd className="order-3 text-sm opacity-70">Average debt score {s.average_debt_score.toFixed(1)}</dd>
            </div>
            <Stat className="p-6" value={s.total_debt_items} label="Debt items" />
            <Stat className="p-6" value={s.total_effort_hours} label="Effort hours" />
            <Stat className="p-6" value={s.total_cost} format="money" label="Estimated cost" />
          </dl>
        </Card>

        <TabList value={tab} onChange={setTab} role="tablist">
          {TABS.map((t) => <Tab key={t} value={t} label={label(t)} panelId={`debt-${t}`} />)}
        </TabList>

        {tab === "overview" && (
          <Grid gap={6} id="debt-overview" role="tabpanel" className="lg:grid-cols-2">
            <Card>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Effort by category</Heading>
                  <Text type="supporting">Hours to pay down each kind of debt.</Text>
                </VStack>
                <CategoryChart breakdown={s.category_breakdown} />
              </VStack>
            </Card>
            <Card>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Applications by grade</Heading>
                  <Text type="supporting">A carries the least debt, F the most.</Text>
                </VStack>
                <GradeChart grades={s.apps_by_grade} />
              </VStack>
            </Card>
            {s.recommendations.length > 0 && (
              <Card className="lg:col-span-2">
                <VStack gap={4}>
                  <Heading level={2}>Recommendations</Heading>
                  <List listStyle="disc" density="compact">
                    {s.recommendations.map((r) => <ListItem key={r} label={<Text>{r}</Text>} />)}
                  </List>
                </VStack>
              </Card>
            )}
          </Grid>
        )}

        {tab === "items" && (
          <Card id="debt-items" role="tabpanel">
            <VStack gap={4}>
              <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
                <VStack gap={1}>
                  <Heading level={2}>Priority items</Heading>
                  <Text type="supporting">Highest priority first.</Text>
                </VStack>
                <SegmentedControl size="sm" label="Filter by severity" value={severity} onChange={(v) => v && setSeverity(v as SeverityFilter)}>
                  {SEVERITIES.map((v) => (
                    <SegmentedControlItem key={v} value={v} label={`${label(v)} ${v === "all" ? s.top_priority_items.length : s.top_priority_items.filter((i) => i.severity === v).length}`} />
                  ))}
                </SegmentedControl>
              </HStack>
              <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell className="text-right">Priority</TableHeaderCell>
                    <TableHeaderCell>Application</TableHeaderCell>
                    <TableHeaderCell>Item</TableHeaderCell>
                    <TableHeaderCell>Category</TableHeaderCell>
                    <TableHeaderCell>Severity</TableHeaderCell>
                    <TableHeaderCell className="text-right">Effort</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-12 text-center text-secondary">No {severity} items.</TableCell>
                    </TableRow>
                  ) : (
                    items.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell className="text-right font-semibold tabular-nums">{i.priority_score.toFixed(0)}</TableCell>
                        <TableCell className="font-medium">{i.app_name}</TableCell>
                        <TableCell className="whitespace-normal">{i.title}</TableCell>
                        <TableCell className="text-secondary">{label(i.category)}</TableCell>
                        <TableCell><SeverityBadge level={i.severity} /></TableCell>
                        <TableCell className="text-right tabular-nums">{i.effort_hours}h</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </VStack>
          </Card>
        )}

        {tab === "roadmap" && <VStack id="debt-roadmap" role="tabpanel"><Roadmap id={id} /></VStack>}

        {tab === "trends" && <VStack id="debt-trends" role="tabpanel"><Trends id={id} /></VStack>}
      </VStack>
    </>
  );
}

function Roadmap({ id }: { id: string }) {
  const [params, setParams] = useState<RoadmapParams>(defaultRoadmapParams);
  const { data, isFetching, error } = useQuery({ ...debtRoadmapQuery(id, params), placeholderData: keepPreviousData });
  const form = useForm({
    defaultValues: params,
    validators: { onBlur: roadmapParamsSchema, onSubmit: roadmapParamsSchema },
    onSubmit: ({ value }) => setParams(roadmapParamsSchema.parse(value)),
  });

  const fields = [
    { name: "budget_hours", label: "Hours per sprint", step: 1 },
    { name: "sprint_weeks", label: "Weeks per sprint", step: 1 },
  ] as const;

  return (
    <Card>
      <VStack gap={6}>
        <VStack gap={1}>
          <Heading level={2}>Paydown roadmap</Heading>
          <Text type="supporting">Highest-priority items first, fitted into each sprint&apos;s budget.</Text>
        </VStack>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <HStack gap={4} vAlign="end" wrap="wrap">
            {fields.map((f) => (
              <form.Field key={f.name} name={f.name}>
                {(field) => {
                  const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
                  return (
                    <NumberInput
                      label={f.label}
                      containerClassName="w-40"
                      min={1}
                      step={f.step}
                      value={Number.isNaN(field.state.value) ? null : field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(v) => field.handleChange(v)}
                      status={invalid ? { type: "error", message: field.state.meta.errors.map((e) => e?.message).join(" ") } : undefined}
                    />
                  );
                }}
              </form.Field>
            ))}
            <Button type="submit" variant="primary" label="Plan" isLoading={isFetching} />
          </HStack>
        </form>

        {error ? (
          <Text className="text-error">Could not plan the roadmap: {error.message}</Text>
        ) : !data ? (
          <Skeleton height="16rem" />
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Stat value={data.total_sprints} label="Sprints" sub={`${data.total_sprints * params.sprint_weeks} weeks`} />
              <Stat value={data.total_hours_planned} label="Hours planned" />
              <Stat value={data.completion_percentage} format="percent" decimals={1} label="Debt covered" />
              <Stat value={data.remaining_hours} label="Hours left over" sub={`${data.remaining_items} ${data.remaining_items === 1 ? "item" : "items"}`} />
            </dl>
            <CollapsibleGroup type="multiple" hasDividers className="rounded-lg border px-4">
              {data.sprints.map((sp) => (
                <Collapsible
                  key={sp.sprint}
                  value={String(sp.sprint)}
                  trigger={
                    <HStack gap={4} vAlign="center" wrap="wrap" className="flex-1">
                      <Text weight="semibold">Sprint {sp.sprint}</Text>
                      <Text type="supporting">{day(sp.start_date)} to {day(sp.end_date)}</Text>
                      <Text hasTabularNumbers className="ml-auto">{sp.item_count} {sp.item_count === 1 ? "item" : "items"} · {sp.total_hours}h · {formatMoney(sp.estimated_cost)}</Text>
                    </HStack>
                  }
                >
                  <List density="compact">
                    {sp.items.map((i) => (
                      <ListItem
                        key={i.id}
                        startContent={<SeverityBadge level={i.severity} />}
                        label={i.app_name}
                        description={i.title}
                        endContent={<Text hasTabularNumbers>{i.effort_hours}h</Text>}
                      />
                    ))}
                  </List>
                </Collapsible>
              ))}
            </CollapsibleGroup>
          </>
        )}
      </VStack>
    </Card>
  );
}

function Trends({ id }: { id: string }) {
  const { data: t } = useSuspenseQuery(debtTrendsQuery(id, TREND_DAYS));
  const worse = t.change_percentage > 0;
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Debt over {t.period_days} days</Heading>
          <HStack gap={1.5} vAlign="center">
            {worse ? <TrendUpIcon className="text-eliminate" aria-hidden /> : <TrendDownIcon className="text-invest" aria-hidden />}
            <Text type="supporting">
              <Text weight="semibold" className={worse ? "text-eliminate" : "text-invest"}>{worse ? "+" : ""}{t.change_percentage.toFixed(1)}%</Text> effort hours, {t.trend}
            </Text>
          </HStack>
        </VStack>
        <TrendChart points={t.data_points} />
      </VStack>
    </Card>
  );
}
