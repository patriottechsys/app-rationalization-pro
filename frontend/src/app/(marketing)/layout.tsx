import { AppShell } from "@astryxdesign/core/AppShell";
import { SiteHeader } from "@/components/site/headers";
import { Footer } from "@/components/site/footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppShell height="auto" variant="surface" topNav={<SiteHeader />}>
        {children}
      </AppShell>
      <Footer />
    </>
  );
}
