import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { HydrationBoundary, noop } from "@tanstack/react-query";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/site/page-header";
import { DemoButton } from "@/components/site/actions";
import { CreatePortfolioForm } from "@/components/portfolio/create-portfolio";
import { PortfolioList } from "@/components/portfolio/portfolio-list";
import { api } from "@/lib/api";
import { portfoliosQuery } from "@/lib/queries";
import { dehydrateAll, serverQueryClient } from "@/lib/query-server";

export const metadata: Metadata = { title: "Portfolios" };

export default function PortfoliosPage() {
  return (
    <>
      <PageHeader title="Portfolios" lede="Open one, create one, or load the demo." actions={<DemoButton variant="secondary" />} />
      <Grid className="gap-section lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card padding={0}>
          <Suspense fallback={<ListSkeleton />}>
            <PortfolioListData />
          </Suspense>
        </Card>
        <Card padding={6} className="h-fit">
          <VStack gap={6}>
            <VStack gap={1}>
              <Heading level={2} className="font-display text-display-3">New portfolio</Heading>
              <Text type="supporting">Start empty, add applications next.</Text>
            </VStack>
            <CreatePortfolioForm />
          </VStack>
        </Card>
      </Grid>
    </>
  );
}

async function PortfolioListData() {
  await connection(); // request-time data: keep it out of the prerendered shell
  const qc = serverQueryClient();
  void qc.query({ ...portfoliosQuery(), queryFn: api.portfolios }).catch(noop);
  return (
    <HydrationBoundary state={dehydrateAll(qc)}>
      <PortfolioList />
    </HydrationBoundary>
  );
}

function ListSkeleton() {
  return (
    <List hasDividers density="spacious" aria-busy="true" aria-label="Loading portfolios">
      {[0, 1, 2].map((i) => (
        <ListItem
          key={i}
          label={<Skeleton index={i} width="14rem" height="1.25rem" />}
          endContent={<Skeleton index={i} width="8rem" height="1.25rem" />}
        />
      ))}
    </List>
  );
}
