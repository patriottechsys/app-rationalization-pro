// Migration planner input: the target cloud. Input UX only; the API falls back to AWS on anything else.
import { z } from "zod";

export const CLOUD_PROVIDERS = ["aws", "azure", "gcp"] as const;
export const cloudProviderSchema = z.enum(CLOUD_PROVIDERS);
export type CloudProvider = z.infer<typeof cloudProviderSchema>;

export const PROVIDER_LABELS: Record<string, string> = { aws: "AWS", azure: "Azure", gcp: "Google Cloud", on_premises: "On-premises" };
