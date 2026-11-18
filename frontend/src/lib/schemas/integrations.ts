// Input for a new integration. UX validation only; the backend must validate too.
import { z } from "zod";

export const INTEGRATION_TYPES = ["api", "database", "file_transfer", "message_queue", "event_stream", "manual"] as const;
export const INTEGRATION_SENSITIVITY = ["public", "internal", "confidential", "restricted", "pii"] as const;
/** Target select value for "no app in this portfolio": the integration goes to an external system. */
export const EXTERNAL = "external";

// Blank number inputs give NaN (valueAsNumber); NaN means "not measured" and is sent as null.
const metric = (label: string, max: number) =>
  z.union([z.nan(), z.number().min(0, `${label} cannot be negative`).max(max, `${label} is at most ${max.toLocaleString()}`)]);

export const integrationInputSchema = z
  .object({
    source_app_id: z.string().min(1, "Pick the source application"),
    target_app_id: z.string(),
    external_system: z.string().trim().max(120, "External system is at most 120 characters"),
    integration_type: z.enum(INTEGRATION_TYPES),
    protocol: z.string().trim().max(40, "Protocol is at most 40 characters"),
    data_sensitivity: z.enum(INTEGRATION_SENSITIVITY),
    avg_latency_ms: metric("Latency", 600_000),
    error_rate_percent: metric("Error rate", 100),
    uptime_percent: z.number({ error: "Uptime must be a number" }).min(0, "Uptime cannot be negative").max(100, "Uptime is at most 100"),
    daily_transactions: metric("Daily transactions", 10_000_000_000),
    has_monitoring: z.boolean(),
    has_error_handling: z.boolean(),
    has_retry_mechanism: z.boolean(),
  })
  .refine((v) => v.target_app_id !== EXTERNAL || v.external_system !== "", {
    message: "Name the external system, or pick a target application",
    path: ["external_system"],
  })
  .refine((v) => !v.source_app_id || v.source_app_id !== v.target_app_id, {
    message: "Source and target must differ",
    path: ["target_app_id"],
  });

export type IntegrationInput = z.infer<typeof integrationInputSchema>;

export const emptyIntegration: IntegrationInput = {
  source_app_id: "",
  target_app_id: EXTERNAL,
  external_system: "",
  integration_type: "api",
  protocol: "",
  data_sensitivity: "internal",
  avg_latency_ms: NaN,
  error_rate_percent: NaN,
  uptime_percent: 99.9,
  daily_transactions: NaN,
  has_monitoring: false,
  has_error_handling: false,
  has_retry_mechanism: false,
};

/** Shape the Flask API expects: blanks and NaN become null; an external integration has no target app. */
export function toIntegrationPayload(v: IntegrationInput) {
  const num = (n: number) => (Number.isNaN(n) ? null : n);
  const external = v.target_app_id === EXTERNAL;
  return {
    ...v,
    target_app_id: external ? null : v.target_app_id,
    external_system: external ? v.external_system : null,
    protocol: v.protocol || null,
    avg_latency_ms: num(v.avg_latency_ms),
    error_rate_percent: num(v.error_rate_percent),
    daily_transactions: num(v.daily_transactions),
  };
}
