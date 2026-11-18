import { cn } from "@/lib/utils";
import { site } from "@/config/site";

/**
 * Brand mark: the TIME matrix with one decision made. Threshold lines split the tile into
 * quadrants; the green dot is the decision ("Invest": high value, high quality), the others are pending.
 * Keep in sync with src/app/icon.svg and public/logo.svg.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8 shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect width="64" height="64" rx="15" fill="var(--color-background-inverted, #111317)" />
      <path d="M32 12v40M12 32h40" stroke="#fff" strokeOpacity=".38" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="43" cy="21" r="7.5" fill="var(--invest-bright, #6ee7a0)" />
      <circle cx="21" cy="21" r="3.5" fill="#fff" fillOpacity=".55" />
      <circle cx="21" cy="43" r="3.5" fill="#fff" fillOpacity=".55" />
      <circle cx="43" cy="43" r="3.5" fill="#fff" fillOpacity=".55" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[1.0625rem] font-bold tracking-[-0.02em] whitespace-nowrap">{site.name}</span>
    </span>
  );
}
