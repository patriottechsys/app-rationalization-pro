"use client";

import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useNotify } from "@/hooks/use-notify";
import { useCreatePortfolio } from "@/hooks/use-portfolio-mutations";
import { portfolioInputSchema } from "@/lib/schemas";

type Meta = { isTouched: boolean; isValid: boolean; errors: ({ message?: string } | undefined)[] };
const status = (m: Meta) =>
  m.isTouched && !m.isValid ? { type: "error" as const, message: [...new Set(m.errors.map((e) => e?.message).filter(Boolean))].join(". ") } : undefined;

/** Creates an empty portfolio, then opens its Applications screen to add apps. */
export function CreatePortfolioForm() {
  const router = useRouter();
  const create = useCreatePortfolio();
  const notify = useNotify();
  const form = useForm({
    defaultValues: { name: "", organization: "" },
    validators: { onBlur: portfolioInputSchema, onSubmit: portfolioInputSchema },
    onSubmit: ({ value }) =>
      create.mutateAsync(portfolioInputSchema.parse(value), {
        onSuccess: (p) => {
          notify.success(`${p.name} created`, "Add its applications next.");
          router.push(`/portfolios/${p.id}/applications`);
        },
        onError: (e) => notify.error("Could not create the portfolio", e.message),
      }).catch(() => {}),
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FormLayout>
        <form.Field name="name">
          {(field) => (
            <TextInput
              label="Portfolio name"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(v) => field.handleChange(v)}
              placeholder="Countywide applications FY2027"
              status={status(field.state.meta)}
            />
          )}
        </form.Field>
        <form.Field name="organization">
          {(field) => (
            <TextInput
              label="Organization"
              isOptional
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(v) => field.handleChange(v)}
              placeholder="County or company name"
              status={status(field.state.meta)}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(submitting) => <Button type="submit" variant="primary" label="Create portfolio" isLoading={submitting} width="fit-content" />}
        </form.Subscribe>
      </FormLayout>
    </form>
  );
}
