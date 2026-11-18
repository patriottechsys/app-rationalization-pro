// Site identity and SEO defaults, defined once.
export const site = {
  name: "Rationalize",
  company: "Patriot Tech Systems",
  // Canonical origin for metadata, sitemap and JSON-LD. Set NEXT_PUBLIC_SITE_URL in production.
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, ""),
  title: "Application Rationalization Software for Government and Enterprise IT",
  description:
    "Score every application, classify it with the TIME framework (Tolerate, Invest, Migrate, Eliminate), and check it against CJIS, StateRAMP, TX-RAMP, FISMA, HIPAA, SOX, PCI-DSS and GDPR. No CMDB rollout needed to start.",
  keywords: [
    "application rationalization",
    "application portfolio management",
    "TIME framework",
    "IT portfolio rationalization",
    "government application rationalization",
    "CJIS compliance assessment",
    "StateRAMP",
    "TX-RAMP",
    "application retirement",
    "IT cost optimization",
  ],
} as const;
