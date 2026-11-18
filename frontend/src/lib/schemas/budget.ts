// Input UX only; the backend must validate as well.
import { z } from "zod";

export const budgetInputSchema = z.object({
  total_budget: z
    .number({ error: "Total budget must be a number" })
    .min(1, "Total budget must be more than 0")
    .max(100_000_000_000, "Total budget looks too large"),
});
export type BudgetInput = z.infer<typeof budgetInputSchema>;
