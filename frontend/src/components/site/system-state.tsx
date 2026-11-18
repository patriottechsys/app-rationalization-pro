import type { ReactNode } from "react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/** Shared layout for 404 and error screens: a big code, a dry headline, a useful way out. */
export function SystemState({ code, title, children, actions, footnote }: { code: string; title: string; children: string; actions: ReactNode; footnote?: ReactNode }) {
  return (
    <VStack gap={2} hAlign="center" maxWidth="42rem" className="mx-auto py-24">
      <EmptyState
        headingLevel={1}
        title={title}
        description={children}
        actions={actions}
        icon={<span className="font-display text-[clamp(5rem,16vw,9rem)] leading-none font-extrabold tracking-[-0.05em] text-primary/10">{code}</span>}
      />
      {footnote && <Text type="supporting">{footnote}</Text>}
    </VStack>
  );
}
