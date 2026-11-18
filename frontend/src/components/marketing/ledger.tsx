import type { Application } from "@/lib/api-types";
import { formatMoney, summarize, TIME_CATEGORIES, TIME_VERBS } from "@/lib/portfolio";
import { timeColorVar } from "@/components/portfolio/time-badge";
import { CountUp } from "@/components/motion/reveal";

function Row({ label, value, swatch, strong }: { label: React.ReactNode; value: React.ReactNode; swatch?: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex items-baseline gap-3 py-2 font-semibold" : "flex items-baseline gap-3 py-2"}>
      <dt className="flex items-center gap-2 whitespace-nowrap">
        {swatch && <i aria-hidden className="size-2.5 rounded-xs" style={{ background: swatch }} />}
        {label}
      </dt>
      <span aria-hidden className="flex-1 translate-y-[-0.25em] border-b border-dotted border-secondary" />
      <dd className="text-right whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );
}

/** A budget-statement view of a scored portfolio: line items, dotted leaders, a ruled total. */
export function Ledger({ apps, title }: { apps: Application[]; title: string }) {
  const s = summarize(apps);
  const spendOf = (c: string) => apps.filter((a) => a.time_category === c).reduce((t, a) => t + a.cost, 0);
  const share = Math.round((s.underReviewCost / s.totalCost) * 100);

  return (
    <article className="rounded-lg bg-card p-6 text-primary shadow-lg sm:p-8">
      <header className="flex items-baseline justify-between gap-4 border-b-2 border-primary pb-3">
        <h3 className="font-display text-title">{title}</h3>
        <p className="text-label text-secondary">Scoring statement</p>
      </header>
      <dl className="mt-3 text-[0.9375rem]">
        <Row label="Applications reviewed" value={s.count} />
        <Row label="Annual spend scored" value={formatMoney(s.totalCost)} />
      </dl>
      <dl className="mt-3 border-t pt-3 text-[0.9375rem]">
        {TIME_CATEGORIES.map((c) => (
          <Row
            key={c}
            swatch={timeColorVar(c)}
            label={<><span className="font-medium">{TIME_VERBS[c]}</span> <span className="text-secondary">({c}, {s.byCategory[c]} {s.byCategory[c] === 1 ? "app" : "apps"})</span></>}
            value={formatMoney(spendOf(c))}
          />
        ))}
        <Row label="Calls sent to a human" value={s.needsDecision.length} />
      </dl>
      <div className="mt-4 border-t-4 border-double border-primary pt-4">
        <p className="text-label text-secondary">Spend to keep, move or retire</p>
        <p className="mt-1 flex items-baseline justify-between gap-4">
          <span className="font-display text-stat"><CountUp value={s.underReviewCost} format="money-full" /></span>
          <span className="font-display text-stat-sm text-secondary">{share}% of spend</span>
        </p>
      </div>
    </article>
  );
}
