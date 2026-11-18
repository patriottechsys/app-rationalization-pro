"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { emptyTransition, LIFECYCLE_STAGES, transitionInputSchema, type TransitionInput } from "@/lib/schemas/lifecycle";
import type { LifecycleApp } from "@/lib/queries/lifecycle";

type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };
const status = (m: Meta) => (m.isTouched && !m.isValid ? { type: "error" as const, message: [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(", ") } : undefined);

/** Resolves true when the request was accepted, so the form only clears on success. */
export function TransitionForm({ apps, pending, onSubmit }: { apps: LifecycleApp[]; pending: boolean; onSubmit: (v: TransitionInput) => Promise<boolean> }) {
  const form = useForm({
    defaultValues: emptyTransition,
    validators: { onBlur: transitionInputSchema, onSubmit: transitionInputSchema },
    onSubmit: async ({ value, formApi }) => {
      if (await onSubmit(transitionInputSchema.parse(value))) formApi.reset();
    },
  });
  const selects = [
    { name: "app_id", label: "Application", placeholder: "Pick an application", options: apps.map((a) => ({ value: a.app_id, label: `${a.app_name} (${a.current_stage})` })) },
    { name: "to_stage", label: "Move to", placeholder: "Pick a stage", options: LIFECYCLE_STAGES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) })) },
  ] as const;

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <VStack gap={4}>
        {selects.map((s) => (
          <form.Field key={s.name} name={s.name}>
            {(field) => (
              <Selector
                label={s.label}
                placeholder={s.placeholder}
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
        <form.Field name="requested_by">
          {(field) => (
            <TextInput label="Requested by" value={field.state.value} onChange={(v) => field.handleChange(v)} onBlur={field.handleBlur} status={status(field.state.meta)} autoComplete="name" />
          )}
        </form.Field>
        <form.Field name="reason">
          {(field) => (
            <TextArea label="Reason" isOptional rows={3} value={field.state.value} onChange={(v) => field.handleChange(v)} onBlur={field.handleBlur} status={status({ ...field.state.meta, isTouched: true })} />
          )}
        </form.Field>
      </VStack>
      <Button type="submit" variant="primary" label="Request transition" isLoading={pending} />
    </form>
  );
}
