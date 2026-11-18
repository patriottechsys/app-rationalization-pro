"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowClockwiseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { Stat } from "@/components/viz/stat";
import { scoreSeverity, SeverityBadge, severityText, toSeverity } from "@/components/risk/severity";
import { portfolioQuery } from "@/lib/queries";
import { riskHeatmapQuery, type HeatMap } from "@/lib/queries/risk-heatmap";
import { cn } from "@/lib/utils";

const DimensionChart = dynamic(() => import("@/components/risk-heatmap/dimension-chart").then((m) => m.DimensionChart), {
  ssr: false,
  loading: () => <Skeleton height="auto" className="aspect-16/6" />,
});

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function RiskHeatmapView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const { data, refetch, isFetching } = useSuspenseQuery(riskHeatmapQuery(id));
  const mapKeys = Object.keys(data.heat_maps);
  const [mapKey, setMapKey] = useState(mapKeys.includes("category_vs_vendor") ? "category_vs_vendor" : mapKeys[0]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("heatmaps");
  const s = data.summary;

  const hotspots = Object.values(data.heat_maps)
    .flatMap((h) => h.hotspots.map((x) => ({ ...x, map: `${h.x_axis_label} × ${h.y_axis_label}` })))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const profiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.application_profiles
      .filter((p) => !q || [p.app_name, p.category, p.vendor].join(" ").toLowerCase().includes(q))
      .sort((a, b) => b.overall_score - a.overall_score);
  }, [data.application_profiles, query]);

  return (
    <>
      <PageHeader
        title="Risk heat map"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Risk heat map" }]}
        lede={`${s.total_applications} applications across ${Object.keys(s.dimension_averages).length} risk dimensions`}
        actions={
          <Button icon={<ArrowClockwiseIcon />} label="Refresh analysis" onClick={() => void refetch()} isLoading={isFetching} />
        }
      />

      <VStack gap={6}>
        <Card padding={0}>
          <dl className="grid grid-cols-2 divide-border sm:grid-cols-5 sm:divide-x">
            <Stat className="p-6" value={s.total_applications} label="Applications" />
            <Stat className="p-6" value={s.critical_count} label="Critical" valueClassName={s.critical_count ? "text-eliminate" : undefined} />
            <Stat className="p-6" value={s.high_count} label="High" valueClassName={s.high_count ? "text-tolerate" : undefined} />
            <Stat className="p-6" value={s.medium_count} label="Medium" />
            <Stat className="p-6" value={s.low_count} label="Low" />
          </dl>
        </Card>

        {data.alerts.length > 0 && (
          <Panel title="Active alerts" description={`${data.alerts.length} over threshold${data.alerts.length > 5 ? ", showing the first 5" : ""}`}>
            <List hasDividers density="compact">
              {data.alerts.slice(0, 5).map((a) => (
                <ListItem
                  key={a.alert_id}
                  label={<Text weight="medium">{a.title}</Text>}
                  description={<Text type="supporting">{a.description}. Next: {a.recommended_actions.join(", ").toLowerCase()}.</Text>}
                  endContent={<SeverityBadge level={a.severity} />}
                />
              ))}
            </List>
          </Panel>
        )}

        <TabList value={tab} onChange={setTab} hasDivider>
          <Tab value="heatmaps" label="Heat maps" />
          <Tab value="dimensions" label="Dimensions" />
          <Tab value="correlations" label="Correlations" />
          <Tab value="applications" label="Applications" />
        </TabList>

        {tab === "heatmaps" && (
          <>
            <Panel
              title={data.heat_maps[mapKey]?.title ?? ""}
              description="Average risk per cell. Hover a cell for its applications."
              action={
                <SegmentedControl size="sm" value={mapKey} onChange={setMapKey} label="Heat map">
                  {mapKeys.map((k) => (
                    <SegmentedControlItem key={k} value={k} label={`${data.heat_maps[k].x_axis_label} × ${data.heat_maps[k].y_axis_label}`} />
                  ))}
                </SegmentedControl>
              }
            >
              {data.heat_maps[mapKey] && <HeatGrid map={data.heat_maps[mapKey]} />}
            </Panel>
            {hotspots.length > 0 && (
              <Panel title="Hotspots" description="The riskiest cell in each map.">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Cell</TableHeaderCell>
                      <TableHeaderCell>Map</TableHeaderCell>
                      <TableHeaderCell className="text-right">Applications</TableHeaderCell>
                      <TableHeaderCell className="text-right">Risk</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hotspots.map((h) => (
                      <TableRow key={`${h.map}-${h.x}-${h.y}`}>
                        <TableCell className="font-medium">{h.x} / {h.y}</TableCell>
                        <TableCell><Text type="supporting">{h.map}</Text></TableCell>
                        <TableCell className="text-right tabular-nums">{h.apps}</TableCell>
                        <TableCell className="text-right"><SeverityBadge level={scoreSeverity(h.score)} label={h.score.toFixed(0)} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Panel>
            )}
          </>
        )}

        {tab === "dimensions" && (
          <Panel title="Risk by dimension" description="Portfolio average, 0 to 100.">
            <DimensionChart averages={s.dimension_averages} />
          </Panel>
        )}

        {tab === "correlations" && (
          <Panel title="Dimension correlations" description="Which risks rise and fall together across your applications.">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Dimensions</TableHeaderCell>
                  <TableHeaderCell className="text-right">r</TableHeaderCell>
                  <TableHeaderCell>Strength</TableHeaderCell>
                  <TableHeaderCell>Insight</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.correlations.map((c) => (
                  <TableRow key={`${c.dimension_1}-${c.dimension_2}`}>
                    <TableCell className="font-medium">{cap(c.dimension_1)} and {c.dimension_2}</TableCell>
                    <TableCell className={cn("text-right font-semibold tabular-nums", c.correlation > 0 ? "text-eliminate" : "text-invest")}>
                      {c.correlation > 0 ? "+" : ""}{c.correlation.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-secondary capitalize">{c.strength}</TableCell>
                    <TableCell><Text type="supporting">{c.insight}</Text></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}

        {tab === "applications" && (
          <Panel
            title="Applications"
            description="Overall risk and the three dimensions driving it."
            action={
              <TextInput
                type="search"
                label="Search applications"
                isLabelHidden
                placeholder="Search applications"
                startIcon={<MagnifyingGlassIcon aria-hidden />}
                value={query}
                onChange={setQuery}
                width="16rem"
              />
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Application</TableHeaderCell>
                  <TableHeaderCell>Overall risk</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Vendor</TableHeaderCell>
                  <TableHeaderCell>Top risks</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center"><Text type="supporting">No applications match. Clear the search.</Text></TableCell>
                  </TableRow>
                ) : (
                  profiles.map((p) => (
                    <TableRow key={p.app_id}>
                      <TableCell className="font-medium">{p.app_name}</TableCell>
                      <TableCell><SeverityBadge level={p.overall_severity} label={p.overall_score.toFixed(0)} /></TableCell>
                      <TableCell><Text type="supporting">{p.category}</Text></TableCell>
                      <TableCell><Text type="supporting">{p.vendor}</Text></TableCell>
                      <TableCell>
                        {Object.entries(p.dimensions)
                          .sort((a, b) => b[1].score - a[1].score)
                          .slice(0, 3)
                          .map(([dim, d]) => `${cap(dim)} ${d.score.toFixed(0)}`)
                          .join(" · ")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Panel>
        )}
      </VStack>
    </>
  );
}

function Panel({ title, description, action, children }: { title: string; description: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <VStack gap={4}>
        <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
          <VStack gap={1}>
            <Heading level={2}>{title}</Heading>
            <Text type="supporting">{description}</Text>
          </VStack>
          {action}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

/** Rows are the map's y axis, columns its x axis; each cell shows the average risk of the applications in it. */
function HeatGrid({ map }: { map: HeatMap }) {
  const cells = new Map(map.cells.map((c) => [`${c.x_value}\u0000${c.y_value}`, c]));
  return (
    <VStack data-lenis-prevent-wheel>
      <Table dividers="none">
        <TableHeader>
          <TableRow>
            <TableHeaderCell className="text-label whitespace-normal text-secondary">{map.y_axis_label} \ {map.x_axis_label}</TableHeaderCell>
            {map.x_categories.map((x) => (
              <TableHeaderCell key={x} className="text-center text-label whitespace-normal">{x}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {map.y_categories.map((y) => (
            <TableRow key={y}>
              <TableHeaderCell scope="row" className="font-medium text-primary">{y}</TableHeaderCell>
              {map.x_categories.map((x) => {
                const c = cells.get(`${x}\u0000${y}`);
                if (!c?.application_count) {
                  return (
                    <TableCell key={x} className="p-0.5">
                      <span className="block h-10 min-w-16 rounded-sm bg-muted/50" aria-label={`${x}, ${y}: no applications`} role="img" />
                    </TableCell>
                  );
                }
                return (
                  <TableCell key={x} className="p-0.5">
                    <Tooltip
                      delay={0}
                      content={
                        <VStack gap={1} maxWidth="16rem">
                          <Text weight="semibold">{x} / {y}</Text>
                          <Text className="capitalize">Risk {c.risk_score.toFixed(1)} · {c.severity}</Text>
                          <Text>{c.applications.join(", ")}</Text>
                        </VStack>
                      }
                    >
                      <button
                        type="button"
                        className={cn(
                          "block h-10 w-full min-w-16 rounded-sm text-sm font-semibold tabular-nums transition-shadow hover:ring-2 hover:ring-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                          severityText[toSeverity(c.severity)],
                        )}
                        aria-label={`${x}, ${y}: risk ${c.risk_score.toFixed(0)}, ${c.application_count} applications`}
                      >
                        {c.risk_score.toFixed(0)}
                      </button>
                    </Tooltip>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </VStack>
  );
}
