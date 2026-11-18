"use client";

import { useState } from "react";
import { AnchorIcon, ArchiveIcon, ArrowRightIcon, ArrowsLeftRightIcon, CheckCircleIcon, FlaskIcon, InfoIcon, PencilSimpleIcon, TrendDownIcon, TrendUpIcon, XCircleIcon } from "@phosphor-icons/react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Grid } from "@astryxdesign/core/Grid";
import { HoverCard } from "@astryxdesign/core/HoverCard";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout";
import { List, ListItem } from "@astryxdesign/core/List";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { ScoreBar } from "@/components/portfolio/time-badge";
import type { Application, TimeCategory } from "@/lib/api-types";
import { formatMoneyShort, formatScore, needsDecision, scoreRating, TIME_THRESHOLD, TIME_VERBS } from "@/lib/portfolio";
import { modulePath } from "@/config/modules";

const INPUTS = [
  { key: "business_value", label: "Business value", hint: "How much the organization relies on it" },
  { key: "tech_health", label: "Tech health", hint: "How healthy and up to date the technology is" },
  { key: "security", label: "Security", hint: "How well it protects data and users" },
  { key: "strategic_fit", label: "Strategic fit", hint: "How well it fits where IT is heading" },
] as const;

const tone = (c: TimeCategory) => `var(--${c.toLowerCase()})`;
const DECISION_ICON = { Invest: TrendUpIcon, Tolerate: AnchorIcon, Migrate: ArrowsLeftRightIcon, Eliminate: ArchiveIcon } as const;

/** Detail panel for one application: the decision, three figures, and the reasons as visuals. */
export function AppSheet({ app, portfolioId, onClose }: { app: Application | null; portfolioId: string; onClose: () => void }) {
  // The drawer animates out with its children mounted: keep the last app on screen while it closes.
  const [shown, setShown] = useState(app);
  if (app && app !== shown) setShown(app);
  return (
    <Drawer isOpen={!!app} onOpenChange={(open) => !open && onClose()} label={shown?.name ?? "Application"} width="32rem" data-lenis-prevent>
      {shown && <Body key={shown.id} app={shown} portfolioId={portfolioId} onClose={onClose} />}
    </Drawer>
  );
}

const TABS = [
  { value: "why", label: "Why" },
  { value: "inputs", label: "Inputs" },
  { value: "details", label: "Details" },
] as const;

function Body({ app, portfolioId, onClose }: { app: Application; portfolioId: string; onClose: () => void }) {
  const [tab, setTab] = useState<string>("why");
  const cat = app.time_category as TimeCategory | null;
  const meta = [app.vendor, app.department].filter(Boolean).join(" · ");
  const Icon = cat ? DECISION_ICON[cat] : null;

  return (
    <Layout
      header={
        <LayoutHeader hasDivider>
          <VStack gap={3} paddingBlockEnd={2}>
            <DrawerHeader
              title={<span className="font-display text-display-3">{app.name}</span>}
              subtitle={meta || "No vendor or department recorded"}
              onOpenChange={(open) => !open && onClose()}
            />
            {/* One decision, in its colour and plain words */}
            {cat && Icon ? (
              <HStack gap={3} vAlign="center" padding={3} className="rounded-xl" style={{ background: `color-mix(in oklab, ${tone(cat)} 12%, transparent)` }}>
                <span className="grid size-10 place-items-center rounded-lg text-on-dark" style={{ background: tone(cat) }}>
                  <Icon weight="bold" className="size-5" />
                </span>
                <VStack>
                  <Text className="font-display text-title" style={{ color: tone(cat) }}>{TIME_VERBS[cat]}</Text>
                  <Text size="sm" color="secondary">TIME category: {cat}</Text>
                </VStack>
              </HStack>
            ) : (
              <Text as="p" size="sm" color="secondary">Not scored yet. Re-run the analysis.</Text>
            )}
            {needsDecision(app) && (
              <Banner status="warning" title={`The engine recommends ${app.recommendation} instead`} description="Category and action disagree. Decide which one stands." />
            )}
          </VStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent padding={0}>
          {/* Three figures */}
          <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
            {[
              ["Cost / yr", app.cost ? formatMoneyShort(app.cost) : "None"],
              ["Users", app.usage.toLocaleString()],
              ["Score / 100", app.composite_score != null ? app.composite_score.toFixed(1) : "—"],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 px-5 py-4">
                <dt className="truncate text-xs font-medium text-secondary">{label}</dt>
                <dd className="mt-1 truncate font-display text-xl tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <VStack gap={4} paddingInline={6} paddingBlock={5}>
            <TabList value={tab} onChange={setTab} layout="fill" role="tablist">
              {TABS.map((t) => <Tab key={t.value} value={t.value} label={t.label} panelId={`app-tab-${t.value}`} />)}
            </TabList>

            <VStack id={`app-tab-${tab}`} role="tabpanel" aria-label={TABS.find((t) => t.value === tab)?.label}>
              {tab === "why" && <Why app={app} />}
              {tab === "inputs" &&
                INPUTS.map((i) => <ScoreBar key={i.key} label={i.label} hint={i.hint} value={app[i.key]} threshold={TIME_THRESHOLD} />)}
              {tab === "details" && (
                <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                  {[
                    ["Vendor", app.vendor ?? "—"],
                    ["Department", app.department ?? "—"],
                    ["Data sensitivity", <Token key="s" size="sm" className="capitalize" label={app.data_sensitivity ?? "Not set"} />],
                    [
                      "Compliance",
                      app.compliance_requirements?.length ? (
                        <HStack key="c" gap={1} wrap="wrap" hAlign="end">
                          {app.compliance_requirements.map((c) => <Token key={c} size="sm" color="gray" label={c} />)}
                        </HStack>
                      ) : (
                        "None recorded"
                      ),
                    ],
                  ].map(([label, value]) => (
                    <HStack key={label as string} gap={4} hAlign="between" vAlign="center" paddingInline={4} paddingBlock={3}>
                      <dt className="text-secondary">{label}</dt>
                      <dd className="text-right font-medium">{value}</dd>
                    </HStack>
                  ))}
                </dl>
              )}
            </VStack>
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <HStack gap={2}>
            <Button variant="primary" label="Model in What-If" icon={<FlaskIcon />} href={modulePath(portfolioId, "whatif")} className="flex-1" />
            <Button variant="secondary" label="Edit" icon={<PencilSimpleIcon />} href={modulePath(portfolioId, "applications")} />
            <IconButton variant="ghost" label="Open roadmap" icon={<ArrowRightIcon />} href={modulePath(portfolioId, "roadmap")} />
          </HStack>
        </LayoutFooter>
      }
    />
  );
}

/** The reasoning as visuals: position on the TIME matrix, the two threshold checks, the strongest and weakest input. */
function Why({ app }: { app: Application }) {
  const cat = app.time_category as TimeCategory | null;
  const bv = app.time_bv_score, tq = app.time_tq_score;
  if (!cat || bv == null || tq == null) return <Text as="p" size="sm" color="secondary">Run the analysis to see why.</Text>;

  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - 2) / 8) * 100))}%`; // matrix axes span 2 to 10
  const ranked = INPUTS.map((i) => ({ label: i.label, value: app[i.key] })).sort((a, b) => b.value - a.value);
  const strongest = ranked[0], weakest = ranked[ranked.length - 1];

  return (
    <VStack gap={5}>
      <HStack gap={5} vAlign="center">
        {/* Mini TIME matrix: where this app sits against the 6.0 lines */}
        <span className="relative block aspect-square w-32 shrink-0 rounded-lg border border-border bg-muted/40" role="img" aria-label={`Business value ${bv.toFixed(1)}, technical quality ${tq.toFixed(1)}`}>
          <span className="absolute inset-y-0 border-l border-dashed border-border-strong" style={{ left: pct(TIME_THRESHOLD) }} />
          <span className="absolute inset-x-0 border-t border-dashed border-border-strong" style={{ top: `calc(100% - ${pct(TIME_THRESHOLD)})` }} />
          <span
            className="absolute size-4 -translate-x-1/2 translate-y-1/2 rounded-full ring-4 ring-surface"
            style={{ left: pct(bv), bottom: pct(tq), background: tone(cat) }}
          />
          <Text size="3xs" color="secondary" className="absolute bottom-1 left-1.5">More valuable →</Text>
          <Text size="3xs" color="secondary" className="absolute top-1.5 left-1.5">↑ Better tech</Text>
        </span>
        <List density="compact" edge="flush">
          {[
            { label: "Value to the business", v: bv },
            { label: "Technology quality", v: tq },
          ].map(({ label, v }) => {
            const r = scoreRating(v);
            const ok = r.passes;
            const Icon = ok ? CheckCircleIcon : XCircleIcon;
            return (
              <ListItem
                key={label}
                align="start"
                startContent={<Icon weight="fill" className={ok ? "size-5 text-invest" : "size-5 text-eliminate"} />}
                label={<Text size="sm">{label}</Text>}
                description={
                  <Text size="sm" color="primary">
                    <b className="font-display text-base tabular-nums">{formatScore(v)}</b>
                    <Text type="inherit" color="secondary"> / 10 · </Text>
                    <Text type="inherit" weight="medium" style={{ color: ok ? "var(--invest)" : "var(--eliminate)" }}>{r.label}</Text>
                  </Text>
                }
              />
            );
          })}
        </List>
      </HStack>

      {strongest.value === weakest.value ? (
        <Card padding={3}>
          <Text as="p" size="sm" color="secondary">
            All four inputs score <span className="font-display text-base text-primary">{formatScore(strongest.value)} / 10</span>. Adjust them on the Applications page for a sharper call.
          </Text>
        </Card>
      ) : (
        <Grid columns={2} gap={3}>
          {[
            { title: "Strongest", item: strongest, Icon: TrendUpIcon, cls: "text-invest" },
            { title: "Weakest", item: weakest, Icon: TrendDownIcon, cls: "text-eliminate" },
          ].map(({ title, item, Icon, cls }) => (
            <Card key={title} padding={3}>
              <VStack gap={1}>
                <HStack gap={1.5} vAlign="center">
                  <Icon className={`size-4 ${cls}`} />
                  <Text size="xsm" weight="medium" color="secondary">{title}</Text>
                </HStack>
                <Text size="sm" weight="medium" maxLines={1}>{item.label}</Text>
                <Text className="font-display text-lg tabular-nums">
                  {formatScore(item.value)}
                  <Text size="xsm" color="secondary"> / 10 · {scoreRating(item.value).label}</Text>
                </Text>
              </VStack>
            </Card>
          ))}
        </Grid>
      )}

      {(app.time_rationale || app.recommendation_rationale) && (
        <HoverCard
          delay={150}
          placement="above"
          alignment="start"
          touchTrigger="tap"
          label="Engine note"
          className="w-80 text-sm leading-relaxed"
          content={
            <VStack gap={2}>
              <Text size="sm">{app.time_rationale}</Text>
              {app.recommendation_rationale && <Text size="sm" color="secondary">{app.recommendation_rationale}</Text>}
            </VStack>
          }
        >
          <Button variant="ghost" size="sm" icon={<InfoIcon />} label="Engine note" className="w-fit" />
        </HoverCard>
      )}
    </VStack>
  );
}
