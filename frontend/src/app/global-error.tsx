"use client";

import "./layers.css"; // first: names the cascade layers before any other stylesheet
import "./globals.css";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@astryxdesign/core/Button";
import { AstryxProvider } from "@/components/providers/astryx-provider";
import { SystemState } from "@/components/site/system-state";

// Last resort: the root layout itself failed, so this renders its own <html> and <body>.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center bg-body font-sans text-primary">
        <AstryxProvider>
          <main className="page-container">
            <SystemState
              code="500"
              title="The whole thing fell over."
              actions={<Button variant="primary" label="Put it back up" icon={<ArrowClockwiseIcon />} onClick={reset} />}
              footnote={error.digest ? `Reference ${error.digest}.` : undefined}
            >
              Not a page, not a section: the entire app. Impressive, honestly. Try again in a moment.
            </SystemState>
          </main>
        </AstryxProvider>
      </body>
    </html>
  );
}
