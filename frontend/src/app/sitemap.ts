import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// Public, indexable pages only. Add new marketing pages here.
const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/government", priority: 0.8, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${site.url}${p.path}`, priority: p.priority, changeFrequency: p.changeFrequency }));
}
