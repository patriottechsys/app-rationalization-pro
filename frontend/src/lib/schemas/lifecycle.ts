// Input for a lifecycle stage transition request. UX validation only; the backend must validate too.
import { z } from "zod";

/** Stage order from LifecycleManager.STAGE_ORDER (src/rationalization). */
export const LIFECYCLE_STAGES = ["inception", "development", "pilot", "growth", "maturity", "decline", "sunset", "retired"] as const;
export const LIFECYCLE_HEALTH = ["excellent", "good", "fair", "poor", "critical"] as const;

export const transitionInputSchema = z.object({
  app_id: z.string().min(1, "Pick an application"),
  to_stage: z.enum(LIFECYCLE_STAGES, { error: "Pick the target stage" }),
  requested_by: z.string().trim().min(1, "Say who is asking").max(120, "Name is at most 120 characters"),
  reason: z.string().trim().max(1000, "Reason is at most 1000 characters"),
});

export type TransitionInput = z.infer<typeof transitionInputSchema>;

// to_stage starts empty so the user has to choose; the schema rejects it until they do.
export const emptyTransition = { app_id: "", to_stage: "" as TransitionInput["to_stage"], requested_by: "", reason: "" } satisfies TransitionInput;
