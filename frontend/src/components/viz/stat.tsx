import { VStack } from "@astryxdesign/core/VStack";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/motion/reveal";

const sizes = { xl: "text-stat-xl", md: "text-stat", sm: "text-stat-sm" } as const;

/** A big figure with its label. The figure counts up on first view; the real value is server-rendered. */
export function Stat({
  value,
  format = "number",
  decimals = 0,
  suffix,
  label,
  sub,
  size = "md",
  className,
  valueClassName,
}: {
  value: number;
  format?: "number" | "money" | "percent";
  decimals?: number;
  suffix?: string;
  label: string;
  sub?: string;
  size?: keyof typeof sizes;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <VStack gap={2} className={className}>
      <dt className="order-2 text-label opacity-80">{label}</dt>
      <dd className={cn("order-1 font-display", sizes[size], valueClassName)}>
        <CountUp value={value} format={format} decimals={decimals} />
        {suffix && <span className="ml-1 text-[0.45em] font-semibold tracking-normal">{suffix}</span>}
      </dd>
      {sub && <dd className="order-3 text-sm opacity-70">{sub}</dd>}
    </VStack>
  );
}
