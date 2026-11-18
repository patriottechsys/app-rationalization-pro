import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { cn } from "@/lib/utils";
import type { TimeCategory } from "@/lib/api-types";
import { formatScore, scoreRating } from "@/lib/portfolio";

const styles: Record<TimeCategory, string> = {
  Invest: "text-invest bg-invest-soft",
  Tolerate: "text-tolerate bg-tolerate-soft",
  Migrate: "text-migrate bg-migrate-soft",
  Eliminate: "text-eliminate bg-eliminate-soft",
};

export const timeColorVar = (c: TimeCategory) => `var(--${c.toLowerCase()})`;

export function TimeBadge({ category, className }: { category: TimeCategory | null; className?: string }) {
  if (!category) return <Text size="sm" color="secondary">Not analyzed</Text>;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold whitespace-nowrap",
        "before:size-1.5 before:rounded-full before:bg-current",
        styles[category],
        className,
      )}
    >
      {category}
    </span>
  );
}

const RATING_TONE = { Strong: "var(--invest)", Good: "var(--invest)", Weak: "var(--tolerate)", Poor: "var(--eliminate)" } as const;

/** A 0 to 10 score in plain words: "8 / 10 · Strong", a coloured bar, and the passing mark as a tick. */
export function ScoreBar({ label, value, threshold, hint }: { label: string; value: number; threshold: number; hint?: string }) {
  const rating = scoreRating(value);
  const tone = RATING_TONE[rating.label];
  return (
    <VStack gap={1.5} className="mb-4">
      <HStack gap={3} hAlign="between" className="items-baseline">
        <VStack className="min-w-0">
          <Text size="sm" weight="medium">{label}</Text>
          {hint && <Text size="xsm" color="secondary">{hint}</Text>}
        </VStack>
        <Text size="sm" textWrap="nowrap" className="shrink-0">
          <b className="font-display text-base">{formatScore(value)}</b>
          <Text type="inherit" color="secondary"> / 10 · </Text>
          <Text type="inherit" weight="medium" style={{ color: tone }}>{rating.label}</Text>
        </Text>
      </HStack>
      <span
        className="relative block h-1.5 rounded-full bg-muted"
        role="meter"
        aria-label={`${label}: ${formatScore(value)} out of 10, ${rating.label}`}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value}
      >
        <span data-bar className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 10}%`, background: tone }} />
        <span
          className="absolute -inset-y-1 w-0.5 rounded-full bg-primary/50"
          style={{ left: `${threshold * 10}%` }}
          title={`${formatScore(threshold)} is the passing mark`}
        />
      </span>
    </VStack>
  );
}
