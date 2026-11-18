import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Poppins } from "next/font/google";
import "./layers.css"; // first: names the cascade layers before any other stylesheet
import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { AstryxProvider } from "@/components/providers/astryx-provider";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { site } from "@/config/site";

// Self-hosted at build time by next/font: no runtime request to Google.
// Display: Bricolage Grotesque (variable, optical size + width axes) for headlines and big numerals.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", axes: ["opsz", "wdth"], display: "swap" });
// Text and UI: Poppins.
const sans = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.title}`, template: `%s · ${site.name}` },
  description: site.description,
  keywords: [...site.keywords],
  applicationName: site.name,
  authors: [{ name: site.company }],
  creator: site.company,
  publisher: site.company,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.title,
    description: site.description,
    url: "/",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#f7f8f9", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Lenis adds a "lenis" class to <html> on start; suppress only this element's attribute check.
    <html lang="en" className={`${display.variable} ${sans.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <AstryxProvider>
          <QueryProvider>
            <SmoothScroll>{children}</SmoothScroll>
          </QueryProvider>
        </AstryxProvider>
      </body>
    </html>
  );
}
