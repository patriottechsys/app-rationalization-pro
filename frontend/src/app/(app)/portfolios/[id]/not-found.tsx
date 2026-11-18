import { SquaresFourIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@astryxdesign/core/Button";
import { DemoButton } from "@/components/site/actions";
import { SystemState } from "@/components/site/system-state";

export default function PortfolioNotFound() {
  return (
    <SystemState
      code="404"
      title="No portfolio lives here."
      actions={
        <>
          <Button variant="primary" label="All portfolios" icon={<SquaresFourIcon />} href="/portfolios" />
          <DemoButton variant="secondary" label="Load the demo instead" />
        </>
      }
    >
      Either it was deleted, or it never existed and we are both pretending otherwise. Pick a real one.
    </SystemState>
  );
}
