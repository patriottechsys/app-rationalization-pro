"use client";

import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { useCreateDemo, useRunAnalysis } from "@/hooks/use-portfolio-mutations";
import { useNotify } from "@/hooks/use-notify";

type Props = Omit<React.ComponentProps<typeof Button>, "label" | "onClick" | "isLoading">;

/** Creates and scores the demo portfolio, then opens its overview. */
export function DemoButton({ label = "Try the demo portfolio", variant = "primary", ...props }: Props & { label?: string }) {
  const router = useRouter();
  const notify = useNotify();
  const demo = useCreateDemo();
  return (
    <Button
      {...props}
      variant={variant}
      label={demo.isPending ? "Building demo…" : label}
      isLoading={demo.isPending}
      onClick={() =>
        demo.mutate(undefined, {
          onSuccess: (id) => router.push(`/portfolios/${id}`),
          onError: (e) => notify.error("Could not build the demo", `${e.message}. Try again.`),
        })
      }
    />
  );
}

/** Re-scores every application; cached portfolio data refreshes through query invalidation. */
export function RunAnalysisButton({ portfolioId, variant = "primary", ...props }: Props & { portfolioId: string }) {
  const notify = useNotify();
  const run = useRunAnalysis(portfolioId);
  return (
    <Button
      {...props}
      variant={variant}
      label={run.isPending ? "Analyzing…" : "Re-run analysis"}
      isLoading={run.isPending}
      onClick={() => run.mutate(undefined, { onError: (e) => notify.error("Could not run the analysis", `${e.message}. Try again.`) })}
    />
  );
}
