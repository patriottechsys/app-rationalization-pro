import { ADVISOR, MODULES, modulePath, type ModuleGroup, type PortfolioModule } from "@/config/modules";

// Navigation menus, defined once. Headers render these; never hard-code links in components.

export type NavLink = { label: string; href: string; icon?: string; description?: string; disabled?: boolean };
export type NavGroup = { label: string; items: NavLink[] };
export type NavEntry = NavLink | NavGroup;

export const isGroup = (entry: NavEntry): entry is NavGroup => "items" in entry;

export const marketingNav: NavEntry[] = [
  {
    label: "Product",
    items: [
      { label: "TIME analysis", href: "/#time", icon: "ChartScatter", description: "Score every app and see why it lands in Tolerate, Invest, Migrate or Eliminate" },
      { label: "Spend by category", href: "/#numbers", icon: "ChartBar", description: "See where annual cost sits across the portfolio" },
      { label: "Compliance", href: "/#compliance", icon: "ShieldCheck", description: "Check apps against CJIS, StateRAMP, TX-RAMP, FISMA, HIPAA and more" },
      { label: "Every call explained", href: "/#time", icon: "Path", description: "List, score, decide: costs, what-if, roadmap, risk, advisor" },
    ],
  },
  { label: "Government", href: "/government" },
  { label: "Questions", href: "/#faq" },
];

export const footerNav: NavGroup[] = [
  {
    label: "Product",
    items: [
      { label: "TIME analysis", href: "/#time" },
      { label: "Spend by category", href: "/#numbers" },
      { label: "Compliance", href: "/#compliance" },
      { label: "Questions", href: "/#faq" },
    ],
  },
  { label: "Solutions", items: [{ label: "State and local government", href: "/government" }, { label: "Right fit?", href: "/#fit" }] },
  { label: "App", items: [{ label: "Portfolios", href: "/portfolios" }, { label: "Advisor", href: "/chat" }] },
  { label: "Help", items: [{ label: "Questions", href: "/#faq" }, { label: "Sitemap", href: "/sitemap.xml" }] },
];

// Portfolio-scoped menus come from the module registry (src/config/modules.ts).
export function appNav(portfolioId?: string): NavEntry[] {
  const groups: ModuleGroup[] = ["Analyze", "Lenses", "Plan"];
  const link = (m: PortfolioModule): NavLink =>
    portfolioId
      ? { label: m.label, href: modulePath(portfolioId, m.slug), icon: m.icon, description: m.description }
      : { label: m.label, href: "/portfolios", icon: m.icon, description: "Open a portfolio first", disabled: true };
  return [
    { label: "Portfolios", items: [{ label: "All portfolios", href: "/portfolios", icon: "Folders", description: "Open, create or load the demo portfolio" }] },
    ...groups.map((g) => ({ label: g, items: MODULES.filter((m) => m.group === g).map(link) })),
    portfolioId ? { label: ADVISOR.label, href: modulePath(portfolioId, ADVISOR.slug) } : { label: ADVISOR.label, href: "/chat" },
  ];
}
