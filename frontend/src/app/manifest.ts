import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8f9",
    theme_color: "#111317",
    icons: [
      { src: "/logo.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { src: "/logo-512.png", type: "image/png", sizes: "512x512" },
      { src: "/logo-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
    ],
  };
}
