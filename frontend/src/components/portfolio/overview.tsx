"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircleIcon } from "@phosphor-icons/react";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { AppSheet } from "@/components/portfolio/app-sheet";
import { TimeBadge } from "@/components/portfolio/time-badge";
import { Stat } from "@/components/viz/stat";
import type { Application, Portfolio, TimeCategory } from "@/lib/api-types";
import { formatMoney, formatMoneyShort, needsDecision, summarize, TIME_CATEGORIES, TIME_THRESHOLD } from "@/lib/portfolio";

type Filter = "All" | TimeCategory;

// Recharts is heavy: load the charts after the page shell, with skeletons in their place.
const TimeMatrixChart = dynamic(() => import("@/components/charts/time-matrix-chart").then((m) => m.TimeMatrixChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-16/10" />,
});
const SpendByTimeChart = dynamic(() => import("@/components/charts/spend-by-time-chart").then((m) => m.SpendByTimeChart), {
  ssr: false,
  loading: () => <Skeleton height="11rem" />,
});

export function PortfolioOverview({ portfolio, apps }: { portfolio: Portfolio; apps: Application[] }) {
  const [selected, setSelected] = useState<Application | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const s = useMemo(() => summarize(apps), [apps]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => filter === "All" || a.time_category === filter)
      .filter((a) => !q || [a.name, a.vendor, a.department].join(" ").toLowerCase().includes(q))
      .sort((a, b) => b.cost - a.cost);
  }, [apps, filter, query]);

  const analyzed = apps.some((a) => a.time_category);

  return (
    <VStack className="gap-section">
      <Card padding={0}>
        <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
          <Stat className="p-6" value={s.count} label="Applications" />
          <Stat className="p-6" value={s.totalCost} format="money" label="Annual spend" />
          <Stat className="p-6" value={s.underReviewCount} label="Under review" sub={`${formatMoneyShort(s.underReviewCost)} a year`} />
          <Stat className="p-6" value={s.needsDecision.length} label="Need a decision" valueClassName={s.needsDecision.length ? "text-tolerate" : undefined} />
        </dl>
      </Card>

      {!analyzed && apps.length > 0 && (
        <Banner status="warning" role="status" title={<>These applications have not been analyzed yet. Use <b>Re-run analysis</b> to score them.</>} />
      )}

      <Grid className="gap-section lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card padding={6}>
          <VStack gap={4}>
            <CardHead
              title="TIME matrix"
              description={`Each dot is an application, sized by annual cost. Dashed lines mark the ${TIME_THRESHOLD.toFixed(1)} thresholds.`}
            />
            <TimeMatrixChart apps={apps} onSelect={setSelected} />
          </VStack>
        </Card>
        <VStack className="gap-section">
          <Card padding={6}>
            <VStack gap={2}>
              <CardHead title="Needs a decision" description="Recommended action does not follow the TIME category." />
              {s.needsDecision.length === 0 ? (
                <EmptyState
                  isCompact
                  icon={<CheckCircleIcon className="size-8 text-invest" />}
                  title="All clear"
                  description="Every recommendation follows its TIME category."
                />
              ) : (
                <List edge="outset">
                  {s.needsDecision.map((a) => (
                    <ListItem
                      key={a.id}
                      align="start"
                      onClick={() => setSelected(a)}
                      startContent={<TimeBadge category={a.time_category} />}
                      label={<Text weight="semibold">{a.name}</Text>}
                      description={`Category ${a.time_category}, action ${a.recommendation} · ${formatMoneyShort(a.cost)}`}
                      endContent={<Text size="sm" weight="medium" color="accent">Review</Text>}
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
          <Card padding={6}>
            <VStack gap={4}>
              <CardHead title="Spend by TIME category" description="Where the annual cost sits. Hover a slice." />
              <SpendByTimeChart apps={apps} />
            </VStack>
          </Card>
        </VStack>
      </Grid>

      <Card padding={0}>
        <VStack gap={4} padding={6} paddingBlockEnd={3}>
          <CardHead
            title="Applications"
            description={`${rows.length} of ${apps.length} · ${formatMoney(rows.reduce((t, a) => t + a.cost, 0))} a year`}
          />
          <HStack gap={3} vAlign="center" wrap="wrap">
            <TextInput
              type="search"
              label="Search applications"
              isLabelHidden
              value={query}
              onChange={setQuery}
              placeholder="Search applications, vendors, departments"
              width="20rem"
            />
            <SegmentedControl label="Filter by TIME category" value={filter} onChange={(v) => setFilter(v as Filter)}>
              {(["All", ...TIME_CATEGORIES] as Filter[]).map((c) => (
                <SegmentedControlItem key={c} value={c} label={`${c} ${c === "All" ? apps.length : s.byCategory[c]}`} />
              ))}
            </SegmentedControl>
          </HStack>
        </VStack>
        <Table hasHover>
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell className="pl-6">Application</TableHeaderCell>
              <TableHeaderCell>Department</TableHeaderCell>
              <TableHeaderCell>TIME</TableHeaderCell>
              <TableHeaderCell>Action</TableHeaderCell>
              <TableHeaderCell className="text-right">Score</TableHeaderCell>
              <TableHeaderCell className="pr-6 text-right">Annual cost</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-secondary">
                  {apps.length === 0 ? "No applications in this portfolio yet." : `No applications match “${query}”. Clear the search or pick another category.`}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((a) => (
                <TableRow
                  key={a.id}
                  tabIndex={0}
                  onClick={() => setSelected(a)}
                  onKeyDown={(e) => e.key === "Enter" && setSelected(a)}
                  className="cursor-pointer"
                >
                  <TableCell className="pl-6">
                    <Text weight="medium" display="block">{a.name}</Text>
                    <Text size="sm" color="secondary" display="block">{a.vendor}</Text>
                  </TableCell>
                  <TableCell>{a.department}</TableCell>
                  <TableCell><TimeBadge category={a.time_category} /></TableCell>
                  <TableCell>
                    {a.recommendation ?? "—"}
                    {needsDecision(a) && <span className="ml-1.5 text-xs font-medium text-tolerate">Needs decision</span>}
                  </TableCell>
                  <TableCell className="text-right">{a.composite_score?.toFixed(1) ?? "—"}</TableCell>
                  <TableCell className="pr-6 text-right">{formatMoney(a.cost)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <AppSheet app={selected} portfolioId={portfolio.id} onClose={() => setSelected(null)} />
    </VStack>
  );
}

/** Card title and one supporting line. */
function CardHead({ title, description }: { title: string; description: string }) {
  return (
    <VStack gap={1}>
      <Heading level={2} className="text-title">{title}</Heading>
      <Text type="supporting">{description}</Text>
    </VStack>
  );
}
