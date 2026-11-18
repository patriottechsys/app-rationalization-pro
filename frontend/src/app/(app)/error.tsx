"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { ArrowClockwiseIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { SystemState } from "@/components/site/system-state";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Clear failed queries first, or useSuspenseQuery re-throws the cached error instead of refetching.
  const queryErrors = useQueryErrorResetBoundary();
  return (
    <SystemState
      code="500"
      title="Well, that was not on the roadmap."
      actions={
        <>
          <Button variant="primary" label="Try again" icon={<ArrowClockwiseIcon />} onClick={() => { queryErrors.reset(); reset(); }} />
          <Button variant="secondary" label="All portfolios" icon={<SquaresFourIcon />} href="/portfolios" />
        </>
      }
      footnote={error.digest ? `Reference ${error.digest}. Quote it when you complain.` : undefined}
    >
      This screen could not load its data. The analysis service may be napping. Try again; if it keeps
      happening, it is officially a Tolerate.
    </SystemState>
  );
}
