"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { CONTRACT_TYPES, emptyVendor, FINANCIAL_RATINGS, VENDOR_STATUSES, VENDOR_TIERS, vendorInputSchema, type VendorInput } from "@/lib/schemas/vendors";

type NumberName = "annual_spend" | "years_in_business" | "security_score" | "sla_uptime";
type DateName = "contract_start" | "contract_end" | "last_security_audit";
type FlagName = "has_dr_plan" | "has_incident_history" | "publicly_traded";
type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };

const label = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : "Unknown");
const UNKNOWN = "unknown"; // "No rating" is an explicit option rather than an empty selection.
const status = (m: Meta) => (m.isTouched && !m.isValid ? { type: "error" as const, message: [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(", ") } : undefined);

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <VStack as="fieldset" gap={4}>
      <legend className="mb-4"><Heading level={3}>{legend}</Heading></legend>
      {children}
    </VStack>
  );
}

export function VendorForm({ pending, onSubmit, onCancel }: { pending: boolean; onSubmit: (v: VendorInput) => void; onCancel: () => void }) {
  const form = useForm({
    defaultValues: emptyVendor,
    validators: { onBlur: vendorInputSchema, onSubmit: vendorInputSchema },
    onSubmit: ({ value }) => onSubmit(vendorInputSchema.parse(value)),
  });

  const number = (name: NumberName, text: string, step = 1) => (
    <form.Field name={name}>
      {(field) => (
        <NumberInput
          label={text}
          step={step}
          hasClear
          value={Number.isNaN(field.state.value) ? null : field.state.value}
          onChange={(v) => field.handleChange(v ?? Number.NaN)}
          onBlur={field.handleBlur}
          status={status(field.state.meta)}
        />
      )}
    </form.Field>
  );

  const date = (name: DateName, text: string) => (
    <form.Field name={name}>
      {(field) => (
        <DateInput
          label={text}
          hasClear
          value={(field.state.value || undefined) as React.ComponentProps<typeof DateInput>["value"]}
          onChange={(v) => field.handleChange(v ?? "")}
          onBlur={field.handleBlur}
          status={status(field.state.meta)}
        />
      )}
    </form.Field>
  );

  const flag = (name: FlagName, text: string) => (
    <form.Field name={name}>
      {(field) => <CheckboxInput label={text} value={field.state.value} onChange={(v) => field.handleChange(v)} />}
    </form.Field>
  );

  const select = <T extends string>(value: T, onChange: (v: T) => void, text: string, options: readonly T[]) => (
    <Selector
      label={text}
      value={value}
      onChange={(v) => onChange(v as T)}
      options={options.map((o) => ({ value: o, label: o === UNKNOWN ? "Unknown" : /^[A-Z]+$/.test(o) ? o : label(o) }))}
    />
  );

  return (
    <form
      noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Group legend="Vendor">
        <form.Field name="name">
          {(field) => (
            <TextInput
              label="Name"
              value={field.state.value}
              onChange={(v) => field.handleChange(v)}
              onBlur={field.handleBlur}
              status={status(field.state.meta)}
              autoComplete="off"
              hasAutoFocus
            />
          )}
        </form.Field>
        <Grid columns={{ minWidth: 200 }} gap={4}>
          <form.Field name="tier">{(f) => select(f.state.value, f.handleChange, "Tier", VENDOR_TIERS)}</form.Field>
          <form.Field name="status">{(f) => select(f.state.value, f.handleChange, "Status", VENDOR_STATUSES)}</form.Field>
        </Grid>
      </Group>

      <Group legend="Financials">
        <Grid columns={{ minWidth: 180 }} gap={4}>
          {number("annual_spend", "Annual spend ($)", 1000)}
          {number("years_in_business", "Years in business")}
          <form.Field name="financial_rating">
            {(f) => select(f.state.value || UNKNOWN, (v) => f.handleChange(v === UNKNOWN ? "" : (v as VendorInput["financial_rating"])), "Financial rating", [UNKNOWN, ...FINANCIAL_RATINGS])}
          </form.Field>
        </Grid>
      </Group>

      <Group legend="Contract">
        <Grid columns={{ minWidth: 180 }} gap={4}>
          {date("contract_start", "Start")}
          {date("contract_end", "End")}
          <form.Field name="contract_type">{(f) => select(f.state.value, f.handleChange, "Type", CONTRACT_TYPES)}</form.Field>
        </Grid>
      </Group>

      <Group legend="Security and compliance">
        <Grid columns={{ minWidth: 180 }} gap={4}>
          {number("security_score", "Security score (0 to 100)")}
          {number("sla_uptime", "SLA uptime (%)", 0.01)}
          {date("last_security_audit", "Last security audit")}
        </Grid>
        <form.Field name="compliances">
          {(field) => (
            <TextInput
              label="Compliances, comma-separated"
              placeholder="SOC2, ISO27001, HIPAA"
              value={field.state.value}
              onChange={(v) => field.handleChange(v)}
              onBlur={field.handleBlur}
              status={status(field.state.meta)}
            />
          )}
        </form.Field>
        <Grid columns={{ minWidth: 180 }} gap={3}>
          {flag("has_dr_plan", "Has a DR plan")}
          {flag("has_incident_history", "Has incident history")}
          {flag("publicly_traded", "Publicly traded")}
        </Grid>
      </Group>

      <HStack gap={2} className="sticky bottom-0 -mx-4 border-t bg-popover px-4 py-4">
        <Button type="submit" variant="primary" label="Add vendor" isLoading={pending} />
        <Button variant="ghost" label="Cancel" onClick={onCancel} />
      </HStack>
    </form>
  );
}
