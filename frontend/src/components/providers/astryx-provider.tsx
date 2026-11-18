"use client";

import NextLink from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { defaultThemeSlug, themes } from "@/astryx-themes";

/** Astryx theme (light only), Next.js client routing for every Astryx link and Button with href, and toasts. */
export function AstryxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <LinkProvider component={NextLink}>
        <ToastViewport position="bottomEnd" maxVisible={3}>{children}</ToastViewport>
      </LinkProvider>
    </Theme>
  );
}
