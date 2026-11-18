"use client";

import { useForm, useStore } from "@tanstack/react-form";
import { ArchiveIcon, ArrowsClockwiseIcon, ArrowsInIcon, PlayIcon, StackIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Field } from "@astryxdesign/core/Field";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SCENARIO_ACTIONS, SCENARIO_TYPES, scenarioInputSchema, type ScenarioAction, type ScenarioInput, type ScenarioType } from "@/lib/schemas/whatif";
import { formatMoneyShort } from "@/lib/portfolio";
import type { Application } from "@/lib/api-types";

export const SCENARIO_META = {
  retire: { label: "Retire", icon: ArchiveIcon },
  modernize: { label: "Modernize", icon: ArrowsClockwiseIcon },
  consolidate: { label: "Consolidate", icon: ArrowsInIcon },
  combined: { label: "Combined", icon: StackIcon },
} as const;

export function ScenarioForm({
  apps,
  initial,
  pending,
  onSubmit,
}: {
  apps: Application[];
  initial: ScenarioInput;
  pending: boolean;
  onSubmit: (value: ScenarioInput) => void;
}) {
  const form = useForm({
    defaultValues: initial,
    validators: { onBlur: scenarioInputSchema, onSubmit: scenarioInputSchema },
    onSubmit: ({ value }) => onSubmit(scenarioInputSchema.parse(value)),
  });
  const type = useStore(form.store, (s) => s.values.type);
  const actions = useStore(form.store, (s) => s.values.actions);
  const uses = (a: ScenarioAction) => type === a || (type === "combined" && Object.values(actions).includes(a));
  const picked = apps.filter((a) => a.name in actions);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <VStack gap={6}>
        <form.Field name="type">
          {(field) => (
            <Field label="Action" inputID="scenario-type" isGroupLabel>
              <SegmentedControl
                label="Action"
                layout="fill"
                value={field.state.value}
                onChange={(v) => {
                  if (!v) return;
                  field.handleChange(v as ScenarioType);
                  // Picked apps carry over; a single-action scenario applies its action to all of them.
                  if (v !== "combined") form.setFieldValue("actions", Object.fromEntries(Object.keys(actions).map((n) => [n, v as ScenarioAction])));
                }}
              >
                {SCENARIO_TYPES.map((t) => {
                  const Icon = SCENARIO_META[t].icon;
                  return <SegmentedControlItem key={t} value={t} label={SCENARIO_META[t].label} icon={<Icon aria-hidden />} />;
                })}
              </SegmentedControl>
            </Field>
          )}
        </form.Field>

        <form.Field name="actions">
          {(field) => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
            const set = (name: string, action: ScenarioAction | null) => {
              const next = { ...field.state.value };
              if (action) next[name] = action;
              else delete next[name];
              field.handleChange(next);
              field.handleBlur();
            };
            return (
              <Field
                label="Applications"
                inputID="scenario-apps"
                isGroupLabel
                description={`${picked.length} selected · ${formatMoneyShort(picked.reduce((s, a) => s + a.cost, 0))} a year`}
                status={invalid ? { type: "error", message: field.state.meta.errors.map((e) => e?.message).join(" ") } : undefined}
              >
                <ScrollableArea label="Applications" height="18rem" className="rounded-md border" data-lenis-prevent="">
                  <List hasDividers density="compact">
                    {apps.map((a) => (
                      <ListItem
                        key={a.id}
                        label={
                          type === "combined" ? a.name : (
                            <CheckboxInput label={a.name} value={a.name in field.state.value} onChange={(on) => set(a.name, on ? type : null)} aria-invalid={invalid} />
                          )
                        }
                        endContent={
                          <HStack gap={3} vAlign="center">
                            <Text type="supporting" hasTabularNumbers>{formatMoneyShort(a.cost)}</Text>
                            {type === "combined" && (
                              <Selector
                                label={a.name}
                                isLabelHidden
                                size="sm"
                                containerClassName="w-36"
                                value={field.state.value[a.name] ?? "keep"}
                                onChange={(v) => set(a.name, v === "keep" ? null : (v as ScenarioAction))}
                                options={[{ value: "keep", label: "Keep" }, ...SCENARIO_ACTIONS.map((x) => ({ value: x, label: SCENARIO_META[x].label }))]}
                              />
                            )}
                          </HStack>
                        }
                      />
                    ))}
                  </List>
                </ScrollableArea>
              </Field>
            );
          }}
        </form.Field>

        {uses("modernize") && (
          <form.Field name="health_improvement">
            {(field) => (
              <Slider
                label="Health gain"
                min={1}
                max={5}
                step={0.5}
                value={field.state.value}
                onChange={(v: number) => field.handleChange(v)}
                valueDisplay="text"
                formatValue={(v) => `+${v.toFixed(1)}`}
                description="Added to the tech health of each modernized app. One-time cost: 15% of its annual cost per point."
              />
            )}
          </form.Field>
        )}

        {uses("consolidate") && (
          <form.Field name="cost_reduction">
            {(field) => (
              <Slider
                label="Cost cut on the kept app"
                min={5}
                max={60}
                step={5}
                value={Math.round(field.state.value * 100)}
                onChange={(v: number) => field.handleChange(v / 100)}
                valueDisplay="text"
                formatValue={(v) => `${v}%`}
                description="The highest-value app in the group stays; the others retire."
              />
            )}
          </form.Field>
        )}

        <Button type="submit" variant="primary" label="Run scenario" icon={<PlayIcon aria-hidden weight="fill" />} isLoading={pending} />
      </VStack>
    </form>
  );
}
