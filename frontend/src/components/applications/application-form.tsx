"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { formatMoney } from "@/lib/portfolio";
import { applicationInputSchema, COMPLIANCE_FRAMEWORKS, DATA_SENSITIVITY, emptyApplication, type ApplicationInput } from "@/lib/schemas";
import type { Application } from "@/lib/api-types";

const SCORES = [
  { name: "business_value", label: "Business value", hint: "How much the organization depends on it" },
  { name: "tech_health", label: "Tech health", hint: "Supportability, age and stability" },
  { name: "security", label: "Security", hint: "Controls, patching and exposure" },
  { name: "strategic_fit", label: "Strategic fit", hint: "Alignment with where IT is heading" },
] as const;

type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };
const message = (m: Meta) => [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(". ");
// Errors show once the field is touched; pass touched=false for fields that report straight away.
const status = (m: Meta, touched = true) => ((!touched || m.isTouched) && !m.isValid ? { type: "error" as const, message: message(m) } : undefined);
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A titled group of fields. */
function Group({ legend, description, children }: { legend: string; description?: string; children: React.ReactNode }) {
  return (
    <VStack as="fieldset" gap={4}>
      <legend className="mb-4">
        <Heading level={3} className="text-title">{legend}</Heading>
        {description && <Text type="supporting">{description}</Text>}
      </legend>
      {children}
    </VStack>
  );
}

/** Values for editing an existing application (the API returns nulls and 0/1 flags). */
export function toFormValues(app: Application): ApplicationInput {
  const sensitivity = DATA_SENSITIVITY.find((d) => d === app.data_sensitivity) ?? "internal";
  return {
    ...emptyApplication,
    name: app.name,
    department: app.department ?? "",
    vendor: app.vendor ?? "",
    category: app.category ?? "",
    description: app.description ?? "",
    business_value: app.business_value,
    tech_health: app.tech_health,
    security: app.security,
    strategic_fit: app.strategic_fit,
    cost: app.cost,
    usage: app.usage,
    redundancy: app.redundancy === 1,
    data_sensitivity: sensitivity,
    compliance_requirements: (app.compliance_requirements ?? []).filter((c): c is (typeof COMPLIANCE_FRAMEWORKS)[number] =>
      (COMPLIANCE_FRAMEWORKS as readonly string[]).includes(c),
    ),
  };
}

export function ApplicationForm({
  initial,
  mode,
  pending,
  onSubmit,
  onCancel,
}: {
  initial?: ApplicationInput;
  mode: "create" | "edit";
  pending: boolean;
  onSubmit: (value: ApplicationInput) => void;
  onCancel: () => void;
}) {
  const form = useForm({
    defaultValues: initial ?? emptyApplication,
    validators: { onBlur: applicationInputSchema, onSubmit: applicationInputSchema },
    onSubmit: ({ value }) => onSubmit(applicationInputSchema.parse(value)),
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Group legend="Application">
        <FormLayout>
          <form.Field name="name">
            {(field) => (
              <TextInput
                label="Name"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(v) => field.handleChange(v)}
                status={status(field.state.meta)}
                autoComplete="off"
                hasAutoFocus
              />
            )}
          </form.Field>
          <Grid gap={4} className="sm:grid-cols-2">
            {(["department", "vendor"] as const).map((name) => (
              <form.Field key={name} name={name}>
                {(field) => (
                  <TextInput
                    label={capitalize(name)}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(v) => field.handleChange(v)}
                    status={status(field.state.meta)}
                  />
                )}
              </form.Field>
            ))}
          </Grid>
          <form.Field name="description">
            {(field) => (
              <TextArea
                label="Description"
                isOptional
                rows={3}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(v) => field.handleChange(v)}
                status={status(field.state.meta, false)}
              />
            )}
          </form.Field>
        </FormLayout>
      </Group>

      <Group legend="Scores, 0 to 10" description="These drive the composite score and the TIME category.">
        <FormLayout>
          {SCORES.map((s) => (
            <form.Field key={s.name} name={s.name}>
              {(field) => (
                <Slider
                  label={s.label}
                  description={s.hint}
                  min={0}
                  max={10}
                  step={0.5}
                  value={field.state.value}
                  onChange={(v: number) => field.handleChange(v)}
                  formatValue={(v) => v.toFixed(1)}
                  valueDisplay="text"
                />
              )}
            </form.Field>
          ))}
        </FormLayout>
      </Group>

      <Group legend="Cost and usage">
        <FormLayout>
          <Grid gap={4} className="sm:grid-cols-2">
            <form.Field name="cost">
              {(field) => (
                <NumberInput
                  label="Annual cost"
                  min={0}
                  value={Number.isNaN(field.state.value) ? null : field.state.value}
                  formatValue={formatMoney}
                  onBlur={field.handleBlur}
                  onChange={(v) => field.handleChange(v)}
                  status={status(field.state.meta)}
                />
              )}
            </form.Field>
            <form.Field name="usage">
              {(field) => (
                <NumberInput
                  label="Users"
                  min={0}
                  step={1}
                  isIntegerOnly
                  value={Number.isNaN(field.state.value) ? null : field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(v) => field.handleChange(v)}
                  status={status(field.state.meta)}
                />
              )}
            </form.Field>
          </Grid>
          <form.Field name="redundancy">
            {(field) => (
              <CheckboxInput label="Another application already does the same job" value={field.state.value} onChange={(v) => field.handleChange(v)} />
            )}
          </form.Field>
        </FormLayout>
      </Group>

      {/* The update endpoint ignores these two, so they are set when an app is created. */}
      {mode === "create" && (
        <Group legend="Data and compliance">
          <FormLayout>
            <form.Field name="data_sensitivity">
              {(field) => (
                <Selector
                  label="Data sensitivity"
                  options={DATA_SENSITIVITY.map((d) => ({ value: d, label: capitalize(d) }))}
                  value={field.state.value}
                  onChange={(v) => field.handleChange(v as ApplicationInput["data_sensitivity"])}
                  width="100%"
                />
              )}
            </form.Field>
            <form.Field name="compliance_requirements">
              {(field) => (
                <VStack as="fieldset" gap={3}>
                  <legend className="mb-3"><Text size="sm" weight="medium">Compliance obligations</Text></legend>
                  <Grid gap={3} className="grid-cols-2 sm:grid-cols-4">
                    {COMPLIANCE_FRAMEWORKS.map((c) => (
                      <CheckboxInput
                        key={c}
                        label={c}
                        value={field.state.value.includes(c)}
                        onChange={(on) => field.handleChange(on ? [...field.state.value, c] : field.state.value.filter((x) => x !== c))}
                      />
                    ))}
                  </Grid>
                </VStack>
              )}
            </form.Field>
          </FormLayout>
        </Group>
      )}

      <HStack gap={2} paddingInline={4} paddingBlock={4} className="sticky bottom-0 -mx-4 border-t border-border bg-surface">
        <Button type="submit" variant="primary" isLoading={pending} label={mode === "create" ? "Add and score" : "Save and re-score"} />
        <Button variant="ghost" label="Cancel" onClick={onCancel} />
      </HStack>
    </form>
  );
}
