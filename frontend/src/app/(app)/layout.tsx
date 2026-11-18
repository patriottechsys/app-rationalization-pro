import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@astryxdesign/core/AppShell";
import { AppHeader, AppHeaderFallback } from "@/components/site/headers";

// Portfolio data is private: keep every app screen out of search indexes.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      height="auto"
      variant="section"
      topNav={
        <Suspense fallback={<AppHeaderFallback />}>
          <AppHeader />
        </Suspense>
      }
    >
      {/* Side margins and max width for every app screen come from --page-* in globals.css */}
      <div className="page-container page-body">{children}</div>
    </AppShell>
  );
}
