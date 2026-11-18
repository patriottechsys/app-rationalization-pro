import type { NextConfig } from "next";
import { ADVISOR, MODULES } from "./src/config/modules";

// Backend API (today: Flask in web/app.py). Server-only; never exposed to the browser.
const API_URL = (process.env.API_URL ?? "http://127.0.0.1:5001").replace(/\/$/, "");

// shortcut: portfolio pages not yet migrated to Next.js are served by Flask through fallback
// rewrites (strangler migration). Flip `migrated` in src/config/modules.ts once a page exists.
const PORTFOLIO_MODULES = [...MODULES, ADVISOR];
const LEGACY_FLASK_ROUTES = ["/api/:path*", "/explore/:path*", "/chat"];

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Old Flask URLs now served by Next.js pages.
    return [
      { source: "/dashboard", destination: "/portfolios", permanent: true },
      // Old Flask page URLs move under /portfolios/:id/<module>.
      ...PORTFOLIO_MODULES.filter((m) => !m.flask.includes("?")).map((m) => ({
        source: m.flask,
        destination: `/portfolios/:id${m.slug ? `/${m.slug}` : ""}`,
        permanent: true,
      })),
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        ...LEGACY_FLASK_ROUTES.map((source) => ({ source, destination: `${API_URL}${source}` })),
        ...PORTFOLIO_MODULES.filter((m) => !m.migrated).map((m) => ({
          source: `/portfolios/:id/${m.slug}`,
          destination: `${API_URL}${m.flask}`,
        })),
      ],
    };
  },
};

export default nextConfig;
