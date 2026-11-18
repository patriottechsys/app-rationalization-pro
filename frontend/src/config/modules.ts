// Portfolio modules, defined once. Drives the app navigation, the URL scheme
// (/portfolios/:id/<slug>), permanent redirects from old Flask URLs, and the temporary
// fallback that serves not-yet-migrated pages from Flask.

export type ModuleGroup = "Analyze" | "Lenses" | "Plan";

export type PortfolioModule = {
  slug: string;
  label: string;
  /** Phosphor icon name, mapped in src/components/site/nav-icons.tsx. */
  icon: string;
  group: ModuleGroup;
  description: string;
  /** Old Flask page path; `:id` is the portfolio id. */
  flask: string;
  /** true once the page is built in Next.js; false keeps serving the Flask page. */
  migrated: boolean;
};

export const MODULES: PortfolioModule[] = [
  { slug: "", label: "Overview", icon: "SquaresFour", group: "Analyze", description: "TIME matrix, totals and what needs a decision", flask: "/results/:id", migrated: true },
  { slug: "applications", label: "Applications", icon: "Stack", group: "Analyze", description: "Add, edit and score applications", flask: "/portfolio/:id", migrated: true },
  { slug: "executive-dashboard", label: "Executive summary", icon: "PresentationChart", group: "Analyze", description: "One page for leadership", flask: "/executive-dashboard/:id", migrated: true },

  { slug: "costs", label: "Costs", icon: "CurrencyDollar", group: "Lenses", description: "Total cost of ownership and savings", flask: "/costs/:id", migrated: true },
  { slug: "budget", label: "Budget", icon: "Wallet", group: "Lenses", description: "Budget view of the portfolio", flask: "/budget/:id", migrated: true },
  { slug: "vendors", label: "Vendors", icon: "Storefront", group: "Lenses", description: "Spend and exposure by vendor", flask: "/vendors/:id", migrated: true },
  { slug: "compliance", label: "Compliance", icon: "ShieldCheck", group: "Lenses", description: "CJIS, StateRAMP, TX-RAMP, FISMA, HIPAA, SOX, PCI-DSS, GDPR", flask: "/compliance/:id", migrated: true },
  { slug: "risk", label: "Risk", icon: "Warning", group: "Lenses", description: "Risk scores and mitigation per app", flask: "/risk/:id", migrated: true },
  { slug: "risk-heatmap", label: "Risk heatmap", icon: "GridFour", group: "Lenses", description: "Risk across the portfolio at a glance", flask: "/risk-heatmap/:id", migrated: true },
  { slug: "tech-debt", label: "Tech debt", icon: "Wrench", group: "Lenses", description: "Where technical debt sits", flask: "/tech-debt/:id", migrated: true },
  { slug: "dependencies", label: "Dependencies", icon: "TreeStructure", group: "Lenses", description: "How applications depend on each other", flask: "/dependencies/:id", migrated: true },
  { slug: "integrations", label: "Integrations", icon: "Plugs", group: "Lenses", description: "Interfaces between applications", flask: "/integrations/:id", migrated: true },
  { slug: "lifecycle", label: "Lifecycle", icon: "ArrowsClockwise", group: "Lenses", description: "Where each app is in its lifecycle", flask: "/lifecycle/:id", migrated: true },

  { slug: "whatif", label: "What-If", icon: "Flask", group: "Plan", description: "Simulate retire, modernize and consolidate", flask: "/whatif/:id", migrated: true },
  { slug: "roadmap", label: "Roadmap", icon: "MapTrifold", group: "Plan", description: "Phased, prioritized plan", flask: "/roadmap/:id", migrated: true },
  { slug: "migration", label: "Migration", icon: "Swap", group: "Plan", description: "Plan application migrations", flask: "/migration/:id", migrated: true },
  { slug: "clustering", label: "Clustering", icon: "CirclesThree", group: "Plan", description: "Group similar applications", flask: "/clustering/:id", migrated: true },
  { slug: "benchmark", label: "Benchmark", icon: "Ranking", group: "Plan", description: "Compare against industry figures", flask: "/benchmark/:id", migrated: true },
];

/** The portfolio advisor (chat): a top-level nav link rather than a menu item. */
export const ADVISOR: PortfolioModule = {
  slug: "advisor", label: "Advisor", icon: "ChatCircleDots", group: "Analyze", description: "Ask questions about this portfolio", flask: "/chat?portfolio_id=:id", migrated: true,
};

export const modulePath = (id: string, slug: string) => `/portfolios/${id}${slug ? `/${slug}` : ""}`;
