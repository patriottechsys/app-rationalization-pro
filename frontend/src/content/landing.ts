// Landing and government page content. Every claim maps to a shipped capability; see PRODUCT.md.

export const frameworks = [
  { name: "CJIS", scope: "Criminal justice information" },
  { name: "StateRAMP", scope: "State and local cloud security" },
  { name: "TX-RAMP", scope: "Texas state agency cloud" },
  { name: "FISMA", scope: "Federal information security" },
  { name: "HIPAA", scope: "Protected health information" },
  { name: "SOX", scope: "Financial reporting controls" },
  { name: "PCI-DSS", scope: "Payment card data" },
  { name: "GDPR", scope: "EU personal data" },
] as const;

export const steps = [
  { title: "List", metric: "7 inputs", body: "Value, health, security, fit, cost, users, redundancy." },
  { title: "Score", metric: "4 categories", body: "Weighted score and a TIME call against visible thresholds." },
  { title: "Decide", metric: "5 views", body: "Costs, what-if, roadmap, risk and benchmark." },
] as const;

export const lenses = ["Costs", "What-If", "Roadmap", "Risk", "Benchmark", "Advisor"] as const;

export const fit = {
  good: ["Defensible TIME decisions this quarter", "CJIS, StateRAMP, TX-RAMP or HIPAA obligations", "No complete CMDB yet"],
  notYet: ["Automated discovery or CMDB sync", "Single sign-on", "A vendor with its own FedRAMP or StateRAMP authorization"],
} as const;

export const faqs = [
  {
    q: "Do I need a CMDB or a discovery tool to start?",
    a: "No. Enter applications by hand or load the demo portfolio and get recommendations right away. Integrations with discovery tools and CMDBs are not available yet.",
  },
  {
    q: "How is the TIME category decided?",
    a: "Each application gets a business value score and a technical quality score from its inputs. Scores at or above 6.0 count as high. That combination, plus rules for business-critical apps, poor security and redundancy, places the app in Tolerate, Invest, Migrate or Eliminate, and the reasoning is written out for every app.",
  },
  {
    q: "Is this a CJIS, StateRAMP or FedRAMP certification?",
    a: "No. Rationalize assesses your applications against those frameworks' requirements. The product itself is not certified or authorized under them.",
  },
  {
    q: "What powers the advisor?",
    a: "The advisor uses Anthropic's Claude models with your portfolio as context. An administrator connects it with an Anthropic API key.",
  },
  {
    q: "Who is it for?",
    a: "State and local government IT teams (counties, cities and state agencies) and enterprise IT teams rationalizing an application portfolio.",
  },
] as const;
