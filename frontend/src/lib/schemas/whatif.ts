// What-If scenario input. Input UX only: the simulate endpoint must validate too.
import { z } from "zod";
import type { RecommendedScenario, ScenarioStep } from "@/lib/queries/whatif";

export const SCENARIO_TYPES = ["retire", "modernize", "consolidate", "combined"] as const;
export const SCENARIO_ACTIONS = ["retire", "modernize", "consolidate"] as const;
export type ScenarioType = (typeof SCENARIO_TYPES)[number];
export type ScenarioAction = (typeof SCENARIO_ACTIONS)[number];

export const scenarioInputSchema = z
  .object({
    type: z.enum(SCENARIO_TYPES),
    // App name to what happens to it. Single-type scenarios read only the names.
    actions: z.record(z.string(), z.enum(SCENARIO_ACTIONS)),
    health_improvement: z.number({ error: "Health gain must be a number" }).min(1, "Health gain is at least +1").max(5, "Health gain is at most +5"),
    cost_reduction: z.number({ error: "Cost cut must be a number" }).min(0.05, "Cost cut is at least 5%").max(0.6, "Cost cut is at most 60%"),
  })
  .superRefine((v, ctx) => {
    const names = Object.keys(v.actions);
    const merging = v.type === "consolidate" ? names.length : v.type === "combined" ? names.filter((n) => v.actions[n] === "consolidate").length : 0;
    if (names.length === 0) ctx.addIssue({ code: "custom", path: ["actions"], message: "Pick at least one application" });
    else if (merging === 1) ctx.addIssue({ code: "custom", path: ["actions"], message: "Consolidation needs at least two applications" });
  });
export type ScenarioInput = z.infer<typeof scenarioInputSchema>;

export const emptyScenario: ScenarioInput = { type: "retire", actions: {}, health_improvement: 3, cost_reduction: 0.3 };

/** The simulate request body: one step, or several under "combined". */
export function toScenarioPayload(v: ScenarioInput): ScenarioStep | { type: "combined"; scenarios: ScenarioStep[] } {
  const names = Object.keys(v.actions);
  const pick = (a: ScenarioAction) => (v.type === "combined" ? names.filter((n) => v.actions[n] === a) : v.type === a ? names : []);
  const [retire, modernize, consolidate] = SCENARIO_ACTIONS.map(pick);
  const steps: ScenarioStep[] = [];
  if (retire.length) steps.push({ type: "retire", apps: retire });
  if (modernize.length) steps.push({ type: "modernize", apps: modernize, health_improvement: v.health_improvement });
  // shortcut: one consolidation group per run; recommendations with several groups are posted as-is instead.
  if (consolidate.length) steps.push({ type: "consolidate", app_groups: [consolidate], cost_reduction: v.cost_reduction });
  return v.type === "combined" ? { type: "combined", scenarios: steps } : steps[0];
}

/** Loads a recommended scenario into the form so it can be tweaked and re-run. */
export function fromRecommendation(r: RecommendedScenario): ScenarioInput {
  const steps = r.type === "combined" ? (r.scenarios ?? []) : [{ ...r, type: r.type }];
  const actions: Record<string, ScenarioAction> = {};
  let health = emptyScenario.health_improvement;
  for (const s of steps) {
    for (const name of s.apps ?? s.app_groups?.flat() ?? []) actions[name] = s.type;
    if (s.health_improvement) health = s.health_improvement;
  }
  return { ...emptyScenario, type: r.type, actions, health_improvement: health };
}
