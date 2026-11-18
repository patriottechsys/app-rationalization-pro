"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircleIcon, CircleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDate, healthColor } from "@/components/lifecycle/config";
import { lifecycleAppQuery, lifecycleAppsQuery, sunsetPlanQuery } from "@/lib/queries/lifecycle";
import { formatMoney } from "@/lib/portfolio";

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
      {items.map(([k, v]) => (
        <VStack key={k} gap={0.5}>
          <dt className="text-label text-secondary">{k}</dt>
          <dd className="font-display text-lg capitalize tabular-nums">{v}</dd>
        </VStack>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} className="text-title">{title}</Heading>
      {children}
    </VStack>
  );
}

function Loading() {
  return <VStack gap={4}><Skeleton height="7rem" /><Skeleton height="10rem" /></VStack>;
}

function Failed({ message }: { message: string }) {
  return <EmptyState title="Could not load details" description={message} />;
}

export function AppLifecycleDetail({ id, appId }: { id: string; appId: string }) {
  const { data: a, error } = useQuery(lifecycleAppQuery(id, appId));
  if (error) return <Failed message={error.message} />;
  if (!a) return <Loading />;
  const m = a.metrics;
  return (
    <VStack gap={8}>
      <Facts
        items={[
          ["Stage", a.current_stage],
          ["Health", <span key="h" style={{ color: healthColor(a.current_health) }}>{a.current_health}</span>],
          ["Days in stage", <span key="d" className={a.is_overdue ? "text-error" : undefined}>{a.days_in_stage} / {a.expected_duration}</span>],
          ["Age", `${(a.lifecycle_age_days / 365).toFixed(1)} yrs`],
          ["Criticality", a.business_criticality ?? "—"],
          ["Owner", a.owner ?? "—"],
        ]}
      />
      <Section title="Metrics">
        <Facts
          items={[
            ["Users", m.users_count.toLocaleString()],
            ["Transactions a day", m.transactions_per_day.toLocaleString()],
            ["Uptime", `${m.uptime_percentage}%`],
            ["Incidents", m.incident_count],
            ["Satisfaction", `${m.satisfaction_score} / 5`],
            ["Cost a month", formatMoney(m.cost_per_month)],
            ["ROI", `${m.roi_percentage}%`],
          ]}
        />
      </Section>
      <Section title="Stage history">
        <List hasDividers edge="flush">
          {a.timeline.map((t) => (
            <ListItem
              key={t.id}
              label={<Text weight="medium" className="capitalize">{t.from_stage ? `${t.from_stage} → ${t.to_stage}` : t.to_stage}</Text>}
              description={<Text type="supporting">{formatDate(t.date)}{t.notes ? ` · ${t.notes}` : ""}{t.approved_by ? ` · approved by ${t.approved_by}` : ""}</Text>}
            />
          ))}
        </List>
      </Section>
      {a.forecast && a.forecast.forecast.length > 0 && (
        <Section title="Forecast">
          {a.forecast.estimated_retirement && <Text type="supporting">Estimated retirement {formatDate(a.forecast.estimated_retirement)}</Text>}
          <List hasDividers edge="flush">
            {a.forecast.forecast.map((f) => (
              <ListItem
                key={f.stage}
                label={label(f.stage)}
                description={`From ${formatDate(f.estimated_start)}${f.estimated_duration_days ? ` · about ${f.estimated_duration_days} days` : ""}`}
              />
            ))}
          </List>
        </Section>
      )}
    </VStack>
  );
}

export function SunsetPlanDetail({ id, planId }: { id: string; planId: string }) {
  const { data: p, error } = useQuery(sunsetPlanQuery(id, planId));
  const { data: lifecycle } = useQuery(lifecycleAppsQuery(id));
  if (error) return <Failed message={error.message} />;
  if (!p) return <Loading />;
  return (
    <VStack gap={8}>
      <Facts
        items={[
          ["Reason", label(p.reason)],
          ["Target date", formatDate(p.target_date)],
          ["Replacement", p.replacement_app_name ?? lifecycle?.applications.find((a) => a.app_id === p.replacement_app_id)?.app_name ?? p.replacement_app_id ?? "None"],
          ["Savings a year", formatMoney(p.estimated_savings)],
        ]}
      />
      <Section title="Progress">
        <HStack gap={3} vAlign="center">
          <ProgressBar label="Plan progress" isLabelHidden value={p.progress_percentage} />
          <Text hasTabularNumbers className="shrink-0 font-display">{Math.round(p.progress_percentage)}%</Text>
          <Token size="sm" label={label(p.status)} className="shrink-0" />
        </HStack>
      </Section>
      <Section title="Migration steps">
        <List density="compact" edge="flush">
          {p.migration_steps.map((s) => (
            <ListItem
              key={s.order}
              align="first-line"
              startContent={s.status === "completed" ? <CheckCircleIcon aria-label="Done" weight="fill" className="text-accent" /> : <CircleIcon aria-label="Pending" className="text-secondary" />}
              label={<Text><Text color="secondary" hasTabularNumbers>{s.order}.</Text> {s.step}</Text>}
            />
          ))}
        </List>
      </Section>
      {p.risks.length > 0 && (
        <Section title="Risks">
          <List hasDividers edge="flush">
            {p.risks.map((r) => (
              <ListItem
                key={r.risk}
                align="first-line"
                startContent={<Token size="sm" label={label(r.severity)} color={r.severity === "high" ? "red" : "default"} />}
                label={<Text weight="medium">{r.risk}</Text>}
                description={<Text type="supporting">{r.mitigation}</Text>}
              />
            ))}
          </List>
        </Section>
      )}
    </VStack>
  );
}
