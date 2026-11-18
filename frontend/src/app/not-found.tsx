import type { Metadata } from "next";
import { HouseIcon, SquaresFourIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@astryxdesign/core/Button";
import { SystemState } from "@/components/site/system-state";
import { SiteHeader } from "@/components/site/headers";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
    <SiteHeader />
    <main className="page-container flex flex-1 items-center">
      <SystemState
        code="404"
        title="This page has been rationalized."
        actions={
          <>
            <Button variant="primary" label="Take me home" icon={<HouseIcon />} href="/" />
            <Button variant="secondary" label="Open portfolios" icon={<SquaresFourIcon />} href="/portfolios" />
          </>
        }
      >
        It scored zero on business value, so we retired it. Or the link is mistyped. One of those.
      </SystemState>
    </main>
    </>
  );
}
