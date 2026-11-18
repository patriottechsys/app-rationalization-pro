"use client";

import { usePathname } from "next/navigation";
import { TopNavItem, TopNavMegaMenu, TopNavMegaMenuItem } from "@astryxdesign/core/TopNav";
import { isGroup, type NavEntry } from "@/config/nav";
import { NAV_ICONS } from "@/components/site/nav-icons";

// In-page anchors (/#time) never mark an item as current; only real routes do.
const isCurrent = (pathname: string, href: string) => !href.includes("#") && href === pathname;

/**
 * Top-level entries for TopNav. Groups open on hover (and on focus/click) as icon + label menus.
 * Below the mobile breakpoint AppShell moves the same items into its drawer.
 */
export function NavItems({ entries }: { entries: NavEntry[] }) {
  const pathname = usePathname();
  return entries.map((entry) => {
    if (!isGroup(entry)) {
      return <TopNavItem key={entry.label} label={entry.label} href={entry.href} isSelected={isCurrent(pathname, entry.href)} />;
    }
    return (
      <TopNavMegaMenu
        key={entry.label}
        label={entry.label}
        delay={80}
        items={entry.items.map((item) => {
          const Icon = item.icon ? NAV_ICONS[item.icon] : undefined;
          return (
            <TopNavMegaMenuItem
              key={item.label}
              title={item.label}
              href={item.disabled ? undefined : item.href}
              icon={Icon && <Icon weight="duotone" size={20} />}
            />
          );
        })}
      />
    );
  });
}
