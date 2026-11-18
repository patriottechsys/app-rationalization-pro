"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRightIcon, ArrowsClockwiseIcon, LightbulbIcon, PlugsIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { pixel, proportional, Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { healthConfig } from "@/components/integrations/health";
import { IntegrationForm } from "@/components/integrations/integration-form";
import { useIntegrationMutations } from "@/components/integrations/use-integration-mutations";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { HEALTH_STATUSES, integrationsQuery, type HealthStatus, type Integration } from "@/lib/queries/integrations";

const HealthChart = dynamic(() => import("@/components/integrations/health-chart").then((m) => m.HealthChart), {
  ssr: false,
  loading: () => <Skeleton className="aspect-16/7" />,
});

type Filter = "all" | HealthStatus;
const avg = (xs: Integration[]) => (xs.length ? xs.reduce((s, i) => s + (i.health_score ?? 0), 0) / xs.length : 0);
const typeLabel = (t: string) => (t === "api" ? "API" : t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, " "));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const metric = (v: number | null, unit: string) => (v == null ? "—" : `${v.toLocaleString()}${unit}`);

function HealthLabel({ status }: { status: HealthStatus | null }) {
  if (!status) return <Text type="supporting">Unscored</Text>;
  // Colour matches the health chart, so it comes from the chart config.
  return (
    <HStack as="span" gap={1.5} vAlign="center" className="text-sm font-medium" style={{ color: healthConfig[status].color }}>
      <i className="size-1.5 rounded-full bg-current" />
      {healthConfig[status].label}
    </HStack>
  );
}

export function IntegrationsView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const { data: integrations } = useSuspenseQuery(integrationsQuery(id));
  const { create, remove, analyze } = useIntegrationMutations(id);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const byType = useMemo(() => {
    // Not Map.groupBy: the Node 20 server render lacks it.
    const types = [...new Set(integrations.map((i) => i.integration_type ?? "unknown"))];
    return types
      .map((type) => {
        const xs = integrations.filter((i) => (i.integration_type ?? "unknown") === type);
        return { type, count: xs.length, avg: avg(xs) };
      })
      .sort((a, b) => b.count - a.count);
  }, [integrations]);
  const rows = integrations.filter((i) => filter === "all" || i.health_status === filter);
  const attention = integrations.filter((i) => i.health_status === "unhealthy" || i.health_status === "critical").length;
  const result = analyze.data;
  const add = <Button variant="primary" label="Add integration" icon={<PlusIcon />} onClick={() => setAdding(true)} isDisabled={apps.length === 0} />;

  return (
    <>
      <PageHeader
        title="Integrations"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Integrations" }]}
        lede={integrations.length ? `${integrations.length} interfaces · average health ${Math.round(avg(integrations))}` : "Interfaces between applications and external systems"}
        actions={
          <>
            <Button label="Analyze health" icon={<ArrowsClockwiseIcon />} isLoading={analyze.isPending} isDisabled={integrations.length === 0} onClick={() => analyze.mutate()} />
            {add}
          </>
        }
      />

      {integrations.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PlugsIcon />}
            title="No integrations yet"
            description="Add the interfaces between your applications. Each one is scored on latency, errors, uptime and controls."
            actions={add}
          />
        </Card>
      ) : (
        <VStack gap={5}>
          <Card padding={0}>
            <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
              <Stat className="p-6" value={integrations.length} label="Integrations" />
              <Stat className="p-6" value={avg(integrations)} label="Average health" suffix="/ 100" />
              <Stat className="p-6" value={attention} label="Unhealthy or critical" valueClassName={attention ? "text-error" : undefined} />
              <Stat className="p-6" value={integrations.filter((i) => !i.has_monitoring).length} label="Unmonitored" />
            </dl>
          </Card>

          {result && (
            <Panel
              title="Health analysis"
              badge={<Token size="sm" label={cap(result.overall_health)} color={result.overall_health === "healthy" ? "default" : "red"} />}
              description={`${result.high_risk_integrations?.length ?? 0} high-risk with sensitive data · ${result.bottlenecks?.length ?? 0} high-volume bottlenecks`}
            >
              {result.recommendations?.length ? (
                <List density="compact" edge="flush">
                  {result.recommendations.map((r) => (
                    <ListItem key={r} align="first-line" startContent={<LightbulbIcon aria-hidden className="size-4 text-tolerate" />} label={<Text>{r}</Text>} />
                  ))}
                </List>
              ) : (
                <Text type="supporting">Nothing needs attention.</Text>
              )}
            </Panel>
          )}

          <Grid gap={5} className="lg:grid-cols-5">
            <Panel title="Health" description="Scored from latency, error rate, uptime and operational controls." className="lg:col-span-3">
              <HealthChart integrations={integrations} />
            </Panel>
            <Panel title="By type" description="Count and average health." className="lg:col-span-2">
              <List hasDividers edge="flush">
                {byType.map((t) => (
                  <ListItem
                    key={t.type}
                    label={typeLabel(t.type)}
                    description={`Average health ${Math.round(t.avg)}`}
                    endContent={<Text hasTabularNumbers className="font-display text-lg">{t.count}</Text>}
                  />
                ))}
              </List>
            </Panel>
          </Grid>

          <Panel title="Interfaces">
            <SegmentedControl size="sm" label="Filter by health" value={filter} onChange={(v) => setFilter(v as Filter)}>
              {(["all", ...HEALTH_STATUSES] as Filter[]).map((s) => (
                <SegmentedControlItem key={s} value={s} label={`${cap(s)} ${s === "all" ? integrations.length : integrations.filter((i) => i.health_status === s).length}`} />
              ))}
            </SegmentedControl>
            {rows.length === 0 ? (
              <Text as="p" color="secondary" justify="center" className="py-12">No integrations with this status.</Text>
            ) : (
              <Table
                data={rows}
                idKey="id"
                columns={[
                  {
                    key: "integration",
                    header: "Integration",
                    width: proportional(2, { minWidth: 220 }),
                    renderCell: (i) => (
                      <VStack gap={0.5}>
                        <HStack as="span" gap={2} vAlign="center" className="font-medium">
                          {i.source_app_name ?? "Unknown"} <ArrowRightIcon aria-label="to" className="text-secondary" /> {i.target_app_name ?? i.external_system ?? "External"}
                        </HStack>
                        <Text type="supporting">{[i.integration_type && typeLabel(i.integration_type), i.protocol].filter(Boolean).join(" · ")}</Text>
                      </VStack>
                    ),
                  },
                  { key: "data_sensitivity", header: "Data", renderCell: (i) => <Token size="sm" color="gray" label={i.data_sensitivity === "pii" ? "PII" : cap(i.data_sensitivity ?? "internal")} /> },
                  { key: "avg_latency_ms", header: "Latency", align: "end", renderCell: (i) => <Text hasTabularNumbers>{metric(i.avg_latency_ms, " ms")}</Text> },
                  { key: "error_rate_percent", header: "Errors", align: "end", renderCell: (i) => <Text hasTabularNumbers>{metric(i.error_rate_percent, "%")}</Text> },
                  { key: "uptime_percent", header: "Uptime", align: "end", renderCell: (i) => <Text hasTabularNumbers>{metric(i.uptime_percent, "%")}</Text> },
                  {
                    key: "health",
                    header: "Health",
                    width: pixel(176),
                    renderCell: (i) => (
                      <VStack gap={1.5}>
                        <HStack gap={2} hAlign="between" vAlign="center">
                          <HealthLabel status={i.health_status} />
                          <Text hasTabularNumbers className="font-display">{i.health_score == null ? "—" : Math.round(i.health_score)}</Text>
                        </HStack>
                        <ProgressBar label="Health score" isLabelHidden value={i.health_score ?? 0} />
                      </VStack>
                    ),
                  },
                  {
                    key: "actions",
                    header: <span className="sr-only">Actions</span>,
                    width: pixel(56),
                    renderCell: (i) => (
                      <IconButton
                        variant="ghost"
                        size="sm"
                        label={`Remove integration from ${i.source_app_name}`}
                        icon={<TrashIcon />}
                        isLoading={remove.isPending && remove.variables?.id === i.id}
                        onClick={() => remove.mutate(i)}
                      />
                    ),
                  },
                ]}
              />
            )}
          </Panel>
        </VStack>
      )}

      <Drawer isOpen={adding} onOpenChange={setAdding} label="Add integration" width="36rem" purpose="form" data-lenis-prevent="">
        <DrawerHeader title="Add integration" subtitle="Health is scored as soon as you save." onOpenChange={setAdding} />
        {adding && (
          <IntegrationForm apps={apps} pending={create.isPending} onCancel={() => setAdding(false)} onSubmit={(v) => create.mutate(v, { onSuccess: () => setAdding(false) })} />
        )}
      </Drawer>
    </>
  );
}

function Panel({ title, badge, description, className, children }: { title: string; badge?: React.ReactNode; description?: string; className?: string; children: React.ReactNode }) {
  return (
    <Card className={className}>
      <VStack gap={4}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Heading level={2} className="text-title">{title}</Heading>
            {badge}
          </HStack>
          {description && <Text type="supporting">{description}</Text>}
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}
