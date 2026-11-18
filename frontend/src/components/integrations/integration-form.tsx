"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import {
  EXTERNAL, emptyIntegration, INTEGRATION_SENSITIVITY, INTEGRATION_TYPES, integrationInputSchema, type IntegrationInput,
} from "@/lib/schemas/integrations";
import type { Application } from "@/lib/api-types";

type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };
const status = (m: Meta) => (m.isTouched && !m.isValid ? { type: "error" as const, message: [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(", ") } : undefined);

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <VStack as="fieldset" gap={4}>
      <legend className="mb-4"><Heading level={3}>{legend}</Heading></legend>
      {children}
    </VStack>
  );
}

const label = (s: string) => (s === "pii" || s === "api" ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " "));

export function IntegrationForm({ apps, pending, onSubmit, onCancel }: { apps: Application[]; pending: boolean; onSubmit: (v: IntegrationInput) => void; onCancel: () => void }) {
  const form = useForm({
    defaultValues: emptyIntegration,
    validators: { onBlur: integrationInputSchema, onSubmit: integrationInputSchema },
    onSubmit: ({ value }) => onSubmit(integrationInputSchema.parse(value)),
  });
  const appOptions = apps.map((a) => ({ value: a.id, label: a.name }));
  const selects = [
    { name: "source_app_id", label: "Source application", placeholder: "Pick the sending app", options: appOptions },
    { name: "target_app_id", label: "Target", options: [{ value: EXTERNAL, label: "External system" }, ...appOptions] },
    { name: "integration_type", label: "Type", options: INTEGRATION_TYPES.map((t) => ({ value: t, label: label(t) })) },
    { name: "data_sensitivity", label: "Data sensitivity", options: INTEGRATION_SENSITIVITY.map((t) => ({ value: t, label: label(t) })) },
  ] as const;
  const texts = [
    { name: "external_system", label: "External system", placeholder: "e.g. Salesforce API" },
    { name: "protocol", label: "Protocol", placeholder: "e.g. REST, SOAP, SFTP" },
  ] as const;
  const metrics = [
    { name: "avg_latency_ms", label: "Average latency (ms)", step: 1 },
    { name: "error_rate_percent", label: "Error rate (%)", step: 0.01 },
    { name: "uptime_percent", label: "Uptime (%)", step: 0.01 },
    { name: "daily_transactions", label: "Daily transactions", step: 1 },
  ] as const;
  const controls = [
    { name: "has_monitoring", label: "Monitored" },
    { name: "has_error_handling", label: "Error handling" },
    { name: "has_retry_mechanism", label: "Retries on failure" },
  ] as const;

  return (
    <form
      noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Group legend="Connection">
        <Grid columns={{ minWidth: 200 }} gap={4}>
          {selects.map((s) => (
            <form.Field key={s.name} name={s.name}>
              {(field) => (
                <Selector
                  label={s.label}
                  placeholder={"placeholder" in s ? s.placeholder : undefined}
                  options={[...s.options]}
                  value={field.state.value}
                  onChange={(v) => {
                    field.handleChange(v as never);
                    field.handleBlur();
                  }}
                  status={status(field.state.meta)}
                />
              )}
            </form.Field>
          ))}
          {texts.map((t) => (
            <form.Field key={t.name} name={t.name}>
              {(field) => (
                <TextInput label={t.label} placeholder={t.placeholder} value={field.state.value} onChange={(v) => field.handleChange(v)} onBlur={field.handleBlur} status={status(field.state.meta)} />
              )}
            </form.Field>
          ))}
        </Grid>
      </Group>

      <Group legend="Health metrics">
        <Grid columns={{ minWidth: 200 }} gap={4}>
          {metrics.map((m) => (
            <form.Field key={m.name} name={m.name}>
              {(field) => (
                <NumberInput
                  label={m.label}
                  min={0}
                  step={m.step}
                  hasClear
                  value={Number.isNaN(field.state.value) ? null : field.state.value}
                  onChange={(v) => field.handleChange(v ?? Number.NaN)}
                  onBlur={field.handleBlur}
                  status={status(field.state.meta)}
                />
              )}
            </form.Field>
          ))}
        </Grid>
      </Group>

      <Group legend="Operational controls">
        <VStack gap={3}>
          {controls.map((c) => (
            <form.Field key={c.name} name={c.name}>
              {(field) => <CheckboxInput label={c.label} value={field.state.value} onChange={(v) => field.handleChange(v)} />}
            </form.Field>
          ))}
        </VStack>
      </Group>

      <HStack gap={2} hAlign="end">
        <Button variant="ghost" label="Cancel" onClick={onCancel} />
        <Button type="submit" variant="primary" label="Add integration" isLoading={pending} />
      </HStack>
    </form>
  );
}
