"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowsClockwiseIcon, CirclesThreeIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { useNotify } from "@/hooks/use-notify";
import { postJson } from "@/lib/http";
import { portfolioQuery } from "@/lib/queries";
import { OPPORTUNITY, type Cluster, type ClusteringResult } from "@/lib/queries/clustering";
import { formatMoney } from "@/lib/portfolio";

const ClusterChart = dynamic(() => import("@/components/clustering/cluster-chart").then((m) => m.ClusterChart), {
  ssr: false,
  loading: () => <Skeleton height="16rem" />,
});

export function ClusteringView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const [filter, setFilter] = useState<"all" | "opportunities">("all");
  const [selected, setSelected] = useState<Cluster | null>(null);

  const notify = useNotify();
  // Stateless on the backend (nothing to invalidate): the result lives in the mutation.
  const run = useMutation({
    mutationFn: () => postJson<ClusteringResult>(`/api/clustering/${encodeURIComponent(id)}/analyze`, { num_clusters: null }),
    onSuccess: (r) => notify.success("Clustering done", `${r.num_clusters} clusters · ${r.consolidation_candidates} consolidation candidates`),
    onError: (e) => notify.error("Could not cluster the portfolio", e.message),
  });
  // The old page clustered on load; the ref keeps React's dev double-mount from running it twice.
  const started = useRef(false);
  const { mutate } = run;
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mutate();
  }, [mutate]);

  const r = run.data;
  const opportunities = r?.clusters.filter((c) => c.consolidation_potential >= OPPORTUNITY) ?? [];
  const rows = filter === "all" ? r?.clusters ?? [] : opportunities;

  return (
    <>
      <PageHeader
        title="Clustering"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Clustering" }]}
        lede={r ? `${r.num_clusters} groups of similar applications · ${formatMoney(r.total_consolidation_savings)} to save by consolidating` : "Groups similar applications to find consolidation candidates"}
        actions={<Button label="Re-run clustering" icon={<ArrowsClockwiseIcon />} isLoading={run.isPending} onClick={() => run.mutate()} />}
      />

      {!r ? (
        run.isError ? (
          <Card>
            <EmptyState
              icon={<CirclesThreeIcon />}
              title="Clustering failed"
              description={run.error.message}
              actions={<Button variant="primary" label="Try again" onClick={() => run.mutate()} />}
            />
          </Card>
        ) : (
          <VStack gap={5} aria-busy>
            <Skeleton height="7rem" />
            <Skeleton height="20rem" />
          </VStack>
        )
      ) : (
        <VStack gap={5}>
          <Card padding={0}>
            <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
              <Stat className="p-6" value={r.num_clusters} label="Clusters" />
              <Stat className="p-6" value={r.consolidation_candidates} label="Consolidation candidates" />
              <Stat className="p-6" value={r.overall_silhouette} decimals={2} label="Silhouette score" sub="Separation, −1 to 1" />
              <Stat className="p-6" value={r.total_consolidation_savings} format="money" label="Potential savings" />
            </dl>
          </Card>

          <Grid gap={5} className="lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Card>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Cluster sizes</Heading>
                  <Text type="supporting">Solid bars are consolidation opportunities. Select one for details.</Text>
                </VStack>
                <ClusterChart clusters={r.clusters} onSelect={setSelected} />
              </VStack>
            </Card>
            <Card>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={2}>Biggest savings</Heading>
                  <Text type="supporting">Where consolidation pays most.</Text>
                </VStack>
                <List hasDividers edge="flush">
                  {[...r.clusters].sort((a, b) => b.estimated_savings - a.estimated_savings).slice(0, 5).map((c) => (
                    <ListItem
                      key={c.cluster_id}
                      onClick={() => setSelected(c)}
                      label={c.name}
                      description={`Cluster ${c.cluster_id + 1} · ${c.application_count} ${c.application_count === 1 ? "app" : "apps"}`}
                      endContent={<Text className="font-display text-lg" hasTabularNumbers>{formatMoney(c.estimated_savings)}</Text>}
                    />
                  ))}
                </List>
              </VStack>
            </Card>
          </Grid>

          <Card>
            <VStack gap={4}>
              <Heading level={2}>Clusters</Heading>
              <SegmentedControl size="sm" label="Filter clusters" value={filter} onChange={(v) => v && setFilter(v as typeof filter)}>
                <SegmentedControlItem value="all" label={`All ${r.clusters.length}`} />
                <SegmentedControlItem value="opportunities" label={`Consolidation opportunities ${opportunities.length}`} />
              </SegmentedControl>
              <Table className="whitespace-nowrap [&_td]:max-w-none [&_th]:max-w-none">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Cluster</TableHeaderCell>
                    <TableHeaderCell className="text-right">Apps</TableHeaderCell>
                    <TableHeaderCell className="w-48">Consolidation potential</TableHeaderCell>
                    <TableHeaderCell className="text-right">Savings</TableHeaderCell>
                    <TableHeaderCell>Recommended action</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="py-12 text-center text-secondary">No significant consolidation opportunities found.</TableCell></TableRow>
                  ) : (
                    rows.map((c) => (
                      <TableRow key={c.cluster_id}>
                        <TableCell>
                          <VStack gap={0.5} hAlign="start">
                            <Link weight="medium" onClick={() => setSelected(c)}>{c.name}</Link>
                            <Text type="supporting">Cluster {c.cluster_id + 1} · cohesion {c.cohesion_score.toFixed(2)}</Text>
                          </VStack>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{c.application_count}</TableCell>
                        <TableCell>
                          <VStack gap={1.5}>
                            <Text hasTabularNumbers>{Math.round(c.consolidation_potential * 100)}%</Text>
                            <ProgressBar label="Consolidation potential" isLabelHidden value={c.consolidation_potential * 100} />
                          </VStack>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{formatMoney(c.estimated_savings)}</TableCell>
                        <TableCell>{c.primary_action}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </VStack>
          </Card>
        </VStack>
      )}

      <Drawer isOpen={!!selected} onOpenChange={(open) => !open && setSelected(null)} label={selected?.name ?? "Cluster"} width="36rem" data-lenis-prevent="">
        {selected && (
          <Layout
            header={<DrawerHeader title={selected.name} subtitle={`Cluster ${selected.cluster_id + 1} · ${selected.primary_action}`} onOpenChange={(open) => !open && setSelected(null)} />}
            content={
              <LayoutContent>
                <VStack gap={8}>
                  <dl className="grid grid-cols-3 gap-4">
                    <Stat value={selected.application_count} label="Applications" size="sm" />
                    <Stat value={selected.cohesion_score} decimals={2} label="Cohesion" size="sm" />
                    <Stat value={selected.estimated_savings} format="money" label="Savings" size="sm" />
                  </dl>
                  {selected.characteristics.length > 0 && (
                    <VStack as="section" gap={2}>
                      <Heading level={3}>Characteristics</Heading>
                      <HStack gap={1.5} wrap="wrap">{selected.characteristics.map((c) => <Token key={c} label={c} />)}</HStack>
                    </VStack>
                  )}
                  <VStack as="section" gap={2}>
                    <Heading level={3}>Applications</Heading>
                    <List hasDividers>
                      {selected.applications.map((a) => (
                        <ListItem
                          key={a.app_id}
                          label={a.app_name}
                          description={a.category || a.vendor ? [a.category, a.vendor].filter(Boolean).join(" · ") : undefined}
                          endContent={<Text hasTabularNumbers>{formatMoney(a.annual_cost)}</Text>}
                        />
                      ))}
                    </List>
                  </VStack>
                </VStack>
              </LayoutContent>
            }
          />
        )}
      </Drawer>
    </>
  );
}
