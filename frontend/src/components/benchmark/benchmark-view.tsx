"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowClockwiseIcon, CheckSquareIcon, GaugeIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { portfolioQuery } from "@/lib/queries";
import { benchmarkQuery, type BenchmarkReport } from "@/lib/queries/benchmark";

const HealthChart = dynamic(() => import("@/components/benchmark/benchmark-charts").then((m) => m.HealthChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-3/2" />,
});
const DimensionChart = dynamic(() => import("@/components/benchmark/benchmark-charts").then((m) => m.DimensionChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-3/2" />,
});

const PRACTICE_TABS = [
  ["portfolio_optimization", "Portfolio optimization"],
  ["cost_management", "Cost management"],
  ["risk_management", "Risk management"],
  ["modernization", "Modernization"],
] as const;

export function BenchmarkView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: report, refetch, isFetching } = useSuspenseQuery(benchmarkQuery(id));

  return (
    <>
      <PageHeader
        title="Benchmark"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Benchmark" }]}
        lede={report ? `${report.executive_summary.improvement_potential} · ${report.executive_summary.critical_gaps} critical gaps` : undefined}
        actions={report && (
          <Button icon={<ArrowClockwiseIcon />} label="Re-run benchmark" onClick={() => void refetch()} isLoading={isFetching} />
        )}
      />
      {report ? <Report r={report} /> : (
        <Card>
          <EmptyState icon={<GaugeIcon />} title="Nothing to benchmark yet" description="Add applications to this portfolio to compare it with industry figures." />
        </Card>
      )}
    </>
  );
}

function Report({ r }: { r: BenchmarkReport }) {
  const m = r.maturity_assessment;
  const practices = r.best_practices ?? [];
  const [practiceTab, setPracticeTab] = useState<string>(PRACTICE_TABS[0][0]);
  const xs = practices.filter((p) => p.category === practiceTab);
  return (
    <VStack className="gap-section">
      <Card padding={0}>
        <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
          <VStack gap={2} className="p-6">
            <dt className="order-2 text-label opacity-80">Maturity level</dt>
            <dd className="order-1 font-display text-stat">{m.maturity_level}</dd>
          </VStack>
          <Stat className="p-6" value={m.composite_score} label="Maturity score" sub="of 100" />
          <Stat className="p-6" value={r.health_benchmark.health_score} label="Health score" sub="of 100" />
          <Stat className="p-6" value={r.cost_benchmark.efficiency_score} label="Cost efficiency" sub="of 100" />
        </dl>
      </Card>

      <Grid columns={{ minWidth: 360, max: 2 }} gap={5}>
        <Panel title="Health against benchmark" description={r.health_benchmark.recommendation}>
          <HealthChart health={r.health_benchmark} />
        </Panel>
        <Panel title="Maturity dimensions" description={r.cost_benchmark.recommendation}>
          <DimensionChart scores={m.dimension_scores} />
        </Panel>
      </Grid>

      {r.peer_gaps.length > 0 && (
        <Panel title="Gaps against peers" description={`${r.peer_gaps.length} areas below the benchmark.`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Area</TableHeaderCell>
                <TableHeaderCell>Severity</TableHeaderCell>
                <TableHeaderCell>Gap</TableHeaderCell>
                <TableHeaderCell>Improvement potential</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.peer_gaps.map((g) => (
                <TableRow key={g.area}>
                  <TableCell className="font-medium">{g.area}</TableCell>
                  <TableCell><Token size="sm" color={g.severity === "high" ? "red" : "gray"} label={g.severity} className="capitalize" /></TableCell>
                  <TableCell>
                    <Text display="block">{g.gap}</Text>
                    <Text type="supporting" display="block">{g.recommendation}</Text>
                  </TableCell>
                  <TableCell className="font-medium">{g.estimated_improvement}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      {m.next_level_requirements.length > 0 && (
        <Panel title={`To move beyond ${m.maturity_level}`} description={m.recommendation}>
          <Grid columns={{ minWidth: 240, max: 3 }} gap={3}>
            {m.next_level_requirements.map((req) => (
              <HStack key={req} gap={2} vAlign="start">
                <CheckSquareIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                <Text>{req}</Text>
              </HStack>
            ))}
          </Grid>
        </Panel>
      )}

      {practices.length > 0 && (
        <Panel title="Best practices">
          <TabList value={practiceTab} onChange={setPracticeTab}>
            {PRACTICE_TABS.map(([k, label]) => <Tab key={k} value={k} label={label} />)}
          </TabList>
          {xs.length === 0 ? <Text as="p" type="supporting">No practices in this category.</Text> : (
            <List hasDividers>
              {xs.map((p) => (
                <ListItem
                  key={p.practice}
                  align="start"
                  label={<Text weight="medium">{p.practice}</Text>}
                  description={
                    <VStack gap={1}>
                      <Text type="supporting">{p.description}</Text>
                      <Text>{p.benefit}</Text>
                    </VStack>
                  }
                  endContent={
                    <HStack gap={2}>
                      <Token size="sm" label={`${p.effort} effort`} />
                      <Token size="sm" color={p.impact === "High" ? "blue" : "gray"} label={`${p.impact} impact`} />
                    </HStack>
                  }
                />
              ))}
            </List>
          )}
        </Panel>
      )}
    </VStack>
  );
}

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{title}</Heading>
          {description && <Text type="supporting">{description}</Text>}
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}
