import { Breadcrumbs, BreadcrumbItem } from "@astryxdesign/core/Breadcrumbs";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/** Every screen's title row: optional breadcrumbs, the h1, a one-line lede, and actions on the right. */
export function PageHeader({
  title,
  lede,
  crumbs,
  actions,
}: {
  title: string;
  lede?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap" className="mb-8">
      <VStack gap={2}>
        {crumbs && (
          <Breadcrumbs variant="supporting">
            {crumbs.map((c) => (
              <BreadcrumbItem key={c.label} href={c.href}>{c.label}</BreadcrumbItem>
            ))}
          </Breadcrumbs>
        )}
        <Heading level={1} className="font-display text-display-2">{title}</Heading>
        {lede && <Text as="p" type="large" color="secondary">{lede}</Text>}
      </VStack>
      {actions && <HStack gap={2} wrap="wrap">{actions}</HStack>}
    </HStack>
  );
}
