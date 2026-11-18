import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// Public marketing pages are crawlable; portfolio screens and the API are private.
const PRIVATE = ["/portfolios", "/portfolio/", "/costs/", "/compliance/", "/whatif/", "/roadmap/", "/risk", "/benchmark/", "/dependencies/", "/integrations/", "/vendors/", "/tech-debt/", "/lifecycle/", "/clustering/", "/migration/", "/executive-dashboard/", "/budget/", "/explore/", "/chat", "/api/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
