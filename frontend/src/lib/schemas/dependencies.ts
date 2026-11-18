// Input for a new dependency between two applications. UX validation only; the backend must validate too.
import { z } from "zod";

export const DEPENDENCY_TYPES = ["data", "api", "authentication", "reporting", "infrastructure"] as const;
export const DEPENDENCY_STRENGTHS = ["critical", "strong", "medium", "weak"] as const;

export const dependencyInputSchema = z
  .object({
    source_app_id: z.string().min(1, "Pick the application that depends on another"),
    target_app_id: z.string().min(1, "Pick the application it depends on"),
    dependency_type: z.enum(DEPENDENCY_TYPES),
    strength: z.enum(DEPENDENCY_STRENGTHS),
    description: z.string().trim().max(500, "Description is at most 500 characters"),
  })
  .refine((v) => !v.source_app_id || v.source_app_id !== v.target_app_id, {
    message: "An application cannot depend on itself",
    path: ["target_app_id"],
  });

export type DependencyInput = z.infer<typeof dependencyInputSchema>;

export const emptyDependency: DependencyInput = {
  source_app_id: "",
  target_app_id: "",
  dependency_type: "data",
  strength: "medium",
  description: "",
};

export const toDependencyPayload = (v: DependencyInput) => ({ ...v, description: v.description || null });
