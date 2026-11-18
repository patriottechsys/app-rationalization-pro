"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRightIcon, ArrowsClockwiseIcon, GraphIcon, LightbulbIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { pixel, proportional, Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { DependencyForm } from "@/components/dependencies/dependency-form";
import { useDependencyMutations } from "@/components/dependencies/use-dependency-mutations";
import { applicationsQuery, portfolioQuery } from "@/lib/queries";
import { dependenciesQuery } from "@/lib/queries/dependencies";

const DependencyGraph = dynamic(() => import("@/components/dependencies/dependency-graph").then((m) => m.DependencyGraph), {
  ssr: false,
  loading: () => <Skeleton className="aspect-4/3" />,
});

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function DependenciesView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(id));
  const { data: deps } = useSuspenseQuery(dependenciesQuery(id));
  const { create, remove, analyze } = useDependencyMutations(id);
  const [adding, setAdding] = useState(false);

  const hubs = useMemo(
    () =>
      apps
        .map((app) => ({ app, n: deps.filter((d) => d.source_app_id === app.id || d.target_app_id === app.id).length }))
        .filter((h) => h.n > 0)
        .sort((a, b) => b.n - a.n)
        .slice(0, 5),
    [apps, deps],
  );
  const linked = new Set(deps.flatMap((d) => [d.source_app_id, d.target_app_id]));
  const critical = deps.filter((d) => d.strength === "critical" || d.is_critical_path).length;
  const result = analyze.data;

  const add = <Button variant="primary" label="Add dependency" icon={<PlusIcon />} onClick={() => setAdding(true)} isDisabled={apps.length < 2} />;

  return (
    <>
      <PageHeader
        title="Dependencies"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Dependencies" }]}
        lede={`${deps.length} ${deps.length === 1 ? "link" : "links"} across ${apps.length} applications`}
        actions={
          <>
            <Button label="Analyze dependencies" icon={<ArrowsClockwiseIcon />} isLoading={analyze.isPending} isDisabled={apps.length === 0} onClick={() => analyze.mutate()} />
            {add}
          </>
        }
      />

      <VStack gap={5}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
            <Stat className="p-6" value={apps.length} label="Applications" />
            <Stat className="p-6" value={deps.length} label="Dependencies" />
            <Stat className="p-6" value={critical} label="Critical links" valueClassName={critical ? "text-error" : undefined} />
            <Stat className="p-6" value={apps.length - linked.size} label="Isolated apps" />
          </dl>
        </Card>

        {analyze.isError && (
          <Banner status="error" title="Could not analyze dependencies" description={analyze.error.message} isDismissable onDismiss={() => analyze.reset()} />
        )}

        {result && (
          <Panel
            title="Analysis"
            badge={<Token size="sm" label={`${cap(result.overall_risk_level)} risk`} color={result.overall_risk_level === "low" ? "default" : "red"} />}
            description={`${result.circular_dependency_count} circular · ${result.critical_path_count} critical paths`}
          >
            <Grid columns={{ minWidth: 280 }} gap={6}>
              <VStack gap={2}>
                <Text type="label" color="secondary">Circular dependencies</Text>
                {result.circular_dependencies?.length ? (
                  <List density="compact" edge="flush">
                    {result.circular_dependencies.map((c) => <ListItem key={c.join(">")} label={<Text>{c.join(" → ")}</Text>} />)}
                  </List>
                ) : (
                  <Text type="supporting">None found.</Text>
                )}
              </VStack>
              <VStack gap={2}>
                <Text type="label" color="secondary">Recommendations</Text>
                <List density="compact" edge="flush">
                  {(result.recommendations ?? []).map((r) => (
                    <ListItem key={r} align="first-line" startContent={<LightbulbIcon aria-hidden className="size-4 text-tolerate" />} label={<Text>{r}</Text>} />
                  ))}
                </List>
              </VStack>
            </Grid>
          </Panel>
        )}

        <Grid gap={5} className="lg:grid-cols-5">
          <Panel title="Dependency map" description="Arrows point to what an app depends on. Red marks critical links." className="lg:col-span-3">
            {apps.length ? <DependencyGraph apps={apps} deps={deps} /> : <Text as="p" color="secondary" justify="center" className="py-12">No applications in this portfolio.</Text>}
          </Panel>
          <Panel title="Most connected" description="A failure here reaches the most apps." className="lg:col-span-2">
            {hubs.length ? (
              <List hasDividers edge="flush">
                {hubs.map((h) => (
                  <ListItem key={h.app.id} label={h.app.name} endContent={<Text hasTabularNumbers className="font-display text-lg">{h.n}</Text>} />
                ))}
              </List>
            ) : (
              <Text type="supporting">No links yet.</Text>
            )}
          </Panel>
        </Grid>

        <Panel title="Links">
          {deps.length === 0 ? (
            <EmptyState
              icon={<GraphIcon />}
              title="No dependencies yet"
              description="Record which applications rely on each other to see blast radius and hubs."
              actions={add}
            />
          ) : (
            <Table
              data={deps}
              idKey="id"
              columns={[
                {
                  key: "dependency",
                  header: "Dependency",
                  width: proportional(3, { minWidth: 220 }),
                  renderCell: (d) => (
                    <VStack gap={0.5}>
                      <HStack as="span" gap={2} vAlign="center" className="font-medium">
                        {d.source_app_name ?? "Unknown"} <ArrowRightIcon aria-label="depends on" className="text-secondary" /> {d.target_app_name ?? "Unknown"}
                      </HStack>
                      {d.description && <Text type="supporting">{d.description}</Text>}
                    </VStack>
                  ),
                },
                { key: "dependency_type", header: "Type", renderCell: (d) => cap(d.dependency_type ?? "data") },
                { key: "strength", header: "Strength", renderCell: (d) => <Token size="sm" label={cap(d.strength ?? "medium")} color={d.strength === "critical" ? "red" : "default"} /> },
                {
                  key: "actions",
                  header: <span className="sr-only">Actions</span>,
                  width: pixel(56),
                  renderCell: (d) => (
                    <IconButton
                      variant="ghost"
                      size="sm"
                      label={`Remove ${d.source_app_name} to ${d.target_app_name}`}
                      icon={<TrashIcon />}
                      isLoading={remove.isPending && remove.variables?.id === d.id}
                      onClick={() => remove.mutate(d)}
                    />
                  ),
                },
              ]}
            />
          )}
        </Panel>
      </VStack>

      <Drawer isOpen={adding} onOpenChange={setAdding} label="Add dependency" width="36rem" purpose="form" data-lenis-prevent="">
        <DrawerHeader title="Add dependency" subtitle="One application relies on another for data, an API, sign-in or infrastructure." onOpenChange={setAdding} />
        {adding && (
          <DependencyForm apps={apps} pending={create.isPending} onCancel={() => setAdding(false)} onSubmit={(v) => create.mutate(v, { onSuccess: () => setAdding(false) })} />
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
