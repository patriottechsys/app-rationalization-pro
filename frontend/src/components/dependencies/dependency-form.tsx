"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  DEPENDENCY_STRENGTHS, DEPENDENCY_TYPES, dependencyInputSchema, emptyDependency, type DependencyInput,
} from "@/lib/schemas/dependencies";
import type { Application } from "@/lib/api-types";

type Option = { value: string; label: string };
type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };
const status = (m: Meta) => (m.isTouched && !m.isValid ? { type: "error" as const, message: [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(", ") } : undefined);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function DependencyForm({ apps, pending, onSubmit, onCancel }: { apps: Application[]; pending: boolean; onSubmit: (v: DependencyInput) => void; onCancel: () => void }) {
  const form = useForm({
    defaultValues: emptyDependency,
    validators: { onBlur: dependencyInputSchema, onSubmit: dependencyInputSchema },
    onSubmit: ({ value }) => onSubmit(dependencyInputSchema.parse(value)),
  });
  const appOptions: Option[] = apps.map((a) => ({ value: a.id, label: a.name }));
  const selects = [
    { name: "source_app_id", label: "Application", placeholder: "Pick the dependent app", options: appOptions },
    { name: "target_app_id", label: "Depends on", placeholder: "Pick the app it needs", options: appOptions },
    { name: "dependency_type", label: "Type", options: DEPENDENCY_TYPES.map((t) => ({ value: t, label: cap(t) })) },
    { name: "strength", label: "Strength", options: DEPENDENCY_STRENGTHS.map((s) => ({ value: s, label: cap(s) })) },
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
      </Grid>
      <form.Field name="description">
        {(field) => (
          <TextArea
            label="Description"
            isOptional
            rows={3}
            value={field.state.value}
            onChange={(v) => field.handleChange(v)}
            onBlur={field.handleBlur}
            status={status({ ...field.state.meta, isTouched: true })}
          />
        )}
      </form.Field>
      <HStack gap={2} hAlign="end">
        <Button variant="ghost" label="Cancel" onClick={onCancel} />
        <Button type="submit" variant="primary" label="Add dependency" isLoading={pending} />
      </HStack>
    </form>
  );
}
