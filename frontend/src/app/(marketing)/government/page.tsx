import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { DemoButton } from "@/components/site/actions";
import { JsonLd } from "@/components/site/json-ld";
import { TimeBadge } from "@/components/portfolio/time-badge";
import { sampleApps } from "@/content/sample-portfolio";
import { frameworks } from "@/content/landing";
import { site } from "@/config/site";
import { formatMoney, formatMoneyShort, summarize } from "@/lib/portfolio";

const title = "Application Rationalization for State and Local Government";
const description =
  "Rationalize county, city and state agency application portfolios with the TIME framework, and assess each application against CJIS, StateRAMP, TX-RAMP, FISMA and HIPAA before you retire or modernize it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/government" },
  openGraph: { title, description, url: "/government" },
};

const sample = summarize(sampleApps);
const cjisApps = sampleApps.filter((a) => a.compliance_requirements?.includes("CJIS"));

export default function GovernmentPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          description,
          url: `${site.url}/government`,
          about: { "@type": "SoftwareApplication", name: site.name, applicationCategory: "BusinessApplication" },
        }}
      />
      <section className="page-container pt-16 pb-16 lg:pt-24">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl md:leading-[1.08]">{title}</h1>
          <p className="mt-6 text-lg leading-relaxed text-secondary">
            Counties, cities and state agencies run hundreds of applications across public safety, courts, health and
            human services, tax and elections. Rationalize scores each one, places it in Tolerate, Invest,
            Migrate or Eliminate, and shows the compliance obligations that come with it, so the decision you take to
            commissioners or a budget hearing holds up.
          </p>
          <div className="mt-8 flex flex-wrap items-start gap-3">
            <DemoButton size="lg" />
            <Button size="lg" variant="secondary" label="See how it works" href="/#time" />
          </div>
        </div>
      </section>

      <section aria-labelledby="sample-title" className="border-y bg-card">
        <div className="page-container py-16">
          <h2 id="sample-title" className="text-3xl font-semibold tracking-tight">What a county portfolio looks like</h2>
          <p className="mt-3 max-w-2xl text-secondary">
            A sample county portfolio of {sample.count} applications and {formatMoneyShort(sample.totalCost)} in annual
            spend, scored by the same engine you would use. Sample data, not a customer.
          </p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-sm text-secondary">Invest</dt><dd className="text-3xl font-semibold">{sample.byCategory.Invest}</dd></div>
            <div><dt className="text-sm text-secondary">Tolerate or migrate</dt><dd className="text-3xl font-semibold">{sample.byCategory.Tolerate + sample.byCategory.Migrate}</dd></div>
            <div><dt className="text-sm text-secondary">Eliminate</dt><dd className="text-3xl font-semibold">{sample.byCategory.Eliminate}</dd></div>
            <div><dt className="text-sm text-secondary">Need a human decision</dt><dd className="text-3xl font-semibold">{sample.needsDecision.length}</dd></div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="cjis-title" className="page-container py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="cjis-title" className="text-3xl font-semibold tracking-tight">CJIS obligations next to every decision</h2>
            <p className="mt-4 leading-relaxed text-secondary">
              Sheriff, jail and district attorney systems carry CJIS requirements that shape how and when they can move.
              In the sample, {cjisApps.length} applications are CJIS-bound. Each one shows its TIME category and cost beside
              its compliance obligations, so a migration plan accounts for the security work before it is approved.
            </p>
          </div>
          <Card padding={0}>
            <ul className="divide-y">
              {cjisApps.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="block font-medium">{a.name}</span>
                    <span className="text-sm text-secondary">{a.department} · {formatMoney(a.cost)}</span>
                  </span>
                  <TimeBadge category={a.time_category} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section aria-labelledby="fw-title" className="border-t bg-card">
        <div className="page-container py-16">
          <h2 id="fw-title" className="text-3xl font-semibold tracking-tight">Frameworks assessed for each application</h2>
          <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {frameworks.map((f) => (
              <div key={f.name} className="border-t pt-3">
                <dt className="font-semibold">{f.name}</dt>
                <dd className="text-sm text-secondary">{f.scope}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm text-secondary">
            An assessment of your applications. Rationalize does not hold a FedRAMP, StateRAMP or TX-RAMP
            authorization of its own.
          </p>
        </div>
      </section>
    </>
  );
}
