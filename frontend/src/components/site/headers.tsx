"use client";

import { useParams } from "next/navigation";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { NavItems } from "@/components/site/nav-menu";
import { DemoButton, RunAnalysisButton } from "@/components/site/actions";
import { appNav, marketingNav } from "@/config/nav";
import { site } from "@/config/site";
import { LogoMark } from "@/components/site/logo";

// The logo always goes to the landing page.
const Brand = () => <TopNavHeading logo={<LogoMark />} heading={site.name} headingHref="/" />;

export function SiteHeader() {
  return (
    <TopNav
      label="Main"
      heading={<Brand />}
      startContent={<NavItems entries={marketingNav} />}
      endContent={
        <HStack gap={2} vAlign="center">
          <Button label="Open app" variant="ghost" href="/portfolios" />
          <DemoButton />
        </HStack>
      }
    />
  );
}

export function AppHeader() {
  const { id } = useParams<{ id?: string }>();
  return (
    <TopNav
      label="App"
      heading={<Brand />}
      startContent={<NavItems entries={appNav(id)} />}
      endContent={id ? <RunAnalysisButton portfolioId={id} /> : undefined}
    />
  );
}

export function AppHeaderFallback() {
  return <TopNav label="App" heading={<Brand />} />;
}
