"use client";

import { ArrowClockwiseIcon, HouseIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { SystemState } from "@/components/site/system-state";

export default function MarketingError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page-container flex flex-1 items-center">
      <SystemState
        code="500"
        title="Something broke. Not you. Probably us."
        actions={
          <>
            <Button variant="primary" label="Try again" icon={<ArrowClockwiseIcon />} onClick={reset} />
            <Button variant="secondary" label="Home" icon={<HouseIcon />} href="/" />
          </>
        }
        footnote={error.digest ? `Reference ${error.digest}.` : undefined}
      >
        A page about defending every decision just failed to defend itself. We are aware of the irony.
      </SystemState>
    </main>
  );
}
