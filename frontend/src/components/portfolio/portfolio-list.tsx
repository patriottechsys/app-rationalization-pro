"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DemoButton } from "@/components/site/actions";
import { portfoliosQuery } from "@/lib/queries";
import { formatMoneyShort } from "@/lib/portfolio";

export function PortfolioList() {
  const { data: portfolios } = useSuspenseQuery(portfoliosQuery());

  if (portfolios.length === 0) {
    return (
      <VStack paddingBlock={10} paddingInline={6}>
        <EmptyState headingLevel={2} title="No portfolios yet" description="Load the demo to see every screen filled in." actions={<DemoButton />} />
      </VStack>
    );
  }

  return (
    <List hasDividers density="spacious">
      {portfolios.map((p) => (
        <ListItem
          key={p.id}
          href={`/portfolios/${p.id}`}
          className="group"
          label={<Text size="lg" weight="semibold" maxLines={1}>{p.name}</Text>}
          description={p.organization || "No organization"}
          endContent={
            <HStack gap={8} vAlign="center">
              <Figure value={String(p.total_applications)} label="apps" />
              <Figure value={formatMoneyShort(p.total_cost ?? 0)} label="a year" />
              <ArrowRightIcon aria-hidden className="size-5 text-secondary transition-transform duration-300 ease-emphasized group-hover:translate-x-1" />
            </HStack>
          }
        />
      ))}
    </List>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <VStack hAlign="end">
      <Text className="font-display text-stat-sm">{value}</Text>
      <Text color="secondary" className="text-label">{label}</Text>
    </VStack>
  );
}
