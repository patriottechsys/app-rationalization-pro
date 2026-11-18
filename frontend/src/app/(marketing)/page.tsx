import { CheckIcon, XIcon } from "@phosphor-icons/react/ssr";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/VStack";
import { JsonLd } from "@/components/site/json-ld";
import { ScoreBar, TimeBadge } from "@/components/portfolio/time-badge";
import { HeroScroll } from "@/components/marketing/hero-scroll";
import { Stat } from "@/components/viz/stat";
import { ComplianceGrid } from "@/components/viz/compliance-grid";
import { HoverAccordion } from "@/components/site/hover-accordion";
import { sampleApps, sampleOrg } from "@/content/sample-portfolio";
import { faqs, fit, frameworks } from "@/content/landing";
import { site } from "@/config/site";
import { summarize, TIME_CATEGORIES, TIME_THRESHOLD, TIME_VERBS } from "@/lib/portfolio";
import type { TimeCategory } from "@/lib/api-types";
import { Ledger } from "@/components/marketing/ledger";
import { GrowBars } from "@/components/motion/reveal";

const sample = summarize(sampleApps);
const boundCount = sampleApps.filter((a) => a.compliance_requirements?.length).length;
const example = sampleApps.find((a) => a.name === "Jail Management System") ?? sampleApps[0];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: site.name,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Application portfolio management",
      operatingSystem: "Web",
      description: site.description,
      url: site.url,
      featureList: [
        "Weighted application scoring",
        "TIME framework classification with written rationale",
        "Per-application compliance assessment: CJIS, StateRAMP, TX-RAMP, FISMA, HIPAA, SOX, PCI-DSS, GDPR",
        "Total cost of ownership and savings",
        "What-if scenario simulation",
        "Phased rationalization roadmap",
        "Claude-powered portfolio advisor",
      ],
      image: `${site.url}/logo-512.png`,
      publisher: { "@id": `${site.url}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.company,
      url: site.url,
      logo: { "@type": "ImageObject", url: `${site.url}/logo-512.png`, width: 512, height: 512 },
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

const TIME_MEANING: Record<TimeCategory, string> = {
  Invest: "High value, healthy technology. Fund it.",
  Tolerate: "High value, weaker technology. Run it and plan fixes.",
  Migrate: "Needed work on the wrong platform. Replace the platform.",
  Eliminate: "Low value. Switch it off and recover the spend.",
};

function Heading({ id, children, sub }: { id: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-12 max-w-3xl">
      <h2 id={id} className="font-display text-display-2">{children}</h2>
      {sub && <p className="mt-4 text-lede text-secondary">{sub}</p>}
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <JsonLd data={jsonLd} />

      {/* Hero: scroll-driven, the product sorting a portfolio */}
      <HeroScroll />

      {/* One county, as a budget statement */}
      <section id="numbers" aria-labelledby="numbers-title" className="scroll-mt-nav bg-inverse text-on-inverse">
        <div className="page-container grid items-center gap-12 py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 id="numbers-title" className="font-display text-display-2 text-on-inverse">What one county found.</h2>
            <p className="mt-4 max-w-sm text-lede text-on-inverse/75">
              {sample.count} applications in, one statement out. Every line traces back to a scored app.
            </p>
            <p className="mt-8 text-label text-on-inverse/55">{sampleOrg}. Synthetic data, real scoring engine.</p>
          </div>
          <Ledger apps={sampleApps} title={sampleOrg} />
        </div>
      </section>

      {/* Every call shows its math */}
      <section id="time" aria-labelledby="math-title" className="page-container scroll-mt-nav py-24">
        <Heading id="math-title">Every call shows its math.</Heading>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <Card padding={8}>
            <VStack gap={6}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-display-3">{example.name}</p>
                  <p className="mt-1 text-secondary">{example.department}</p>
                </div>
                <TimeBadge category={example.time_category} className="h-8 px-3 text-sm" />
              </div>
              <GrowBars>
                <ScoreBar label="Business value" value={example.time_bv_score ?? 0} threshold={TIME_THRESHOLD} />
                <ScoreBar label="Technical quality" value={example.time_tq_score ?? 0} threshold={TIME_THRESHOLD} />
              </GrowBars>
              <p className="rounded-md bg-muted p-4 text-sm">{example.time_rationale}</p>
            </VStack>
          </Card>
          <dl className="divide-y border-y">
            {TIME_CATEGORIES.map((c) => (
              <div key={c} className="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 py-4">
                <dt>
                  <span className="block font-display text-title">{TIME_VERBS[c]}</span>
                  <span className="flex items-center gap-1.5 text-label text-secondary">
                    <i aria-hidden className="size-2 rounded-xs" style={{ background: `var(--${c.toLowerCase()})` }} />
                    {c}
                  </span>
                </dt>
                <dd className="text-secondary">{TIME_MEANING[c]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Compliance */}
      <section id="compliance" aria-labelledby="comp-title" className="scroll-mt-nav border-y bg-muted">
        <div className="page-container grid gap-12 py-24 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:items-start">
          <div>
            <h2 id="comp-title" className="font-display text-display-2">Compliance, per app.</h2>
            <dl className="mt-10">
              <Stat value={boundCount} suffix={`/ ${sample.count}`} label="apps carry compliance obligations" valueClassName="text-primary" />
            </dl>
            <ul className="mt-10 flex flex-wrap gap-2">
              {frameworks.map((f) => (
                <li key={f.name} className="rounded-sm border border-border-strong bg-card px-3 py-1.5 text-sm font-semibold" title={f.scope}>{f.name}</li>
              ))}
            </ul>
          </div>
          <Card padding={4} className="sm:p-6">
            <ComplianceGrid apps={sampleApps} frameworks={["CJIS", "HIPAA", "PCI-DSS", "SOX", "StateRAMP"]} />
          </Card>
        </div>
      </section>

      {/* Fit */}
      <section id="fit" aria-labelledby="fit-title" className="scroll-mt-nav border-y bg-muted">
        <div className="page-container grid gap-10 py-20 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <h2 id="fit-title" className="font-display text-display-3">Right fit?</h2>
          <ul className="space-y-4">
            {fit.good.map((t) => (
              <li key={t} className="flex gap-3 text-lede"><CheckIcon aria-hidden className="mt-1 size-5 shrink-0 text-invest" />{t}</li>
            ))}
          </ul>
          <ul className="space-y-4">
            <li className="text-label text-secondary">Not yet</li>
            {fit.notYet.map((t) => (
              <li key={t} className="flex gap-3 text-secondary"><XIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-eliminate" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ: collapsed, kept for buyers and search */}
      <section id="faq" aria-labelledby="faq-title" className="page-container scroll-mt-nav py-24">
        <Heading id="faq-title">Questions</Heading>
        <HoverAccordion items={faqs} />
      </section>

    </>
  );
}
