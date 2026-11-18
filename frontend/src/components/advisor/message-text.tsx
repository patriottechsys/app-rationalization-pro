import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { parseBlocks, parseInline } from "@/components/advisor/markdown";

function InlineText({ text }: { text: string }) {
  return parseInline(text).map((t, i) =>
    t.kind === "b" ? <strong key={i}>{t.text}</strong>
    : t.kind === "i" ? <em key={i}>{t.text}</em>
    : t.kind === "code" ? <Text key={i} type="code">{t.text}</Text>
    : t.text,
  );
}

/** Renders advisor text with a small markdown subset. Everything is React text, so model output cannot inject HTML. */
export function MessageText({ text }: { text: string }) {
  return (
    <VStack gap={3} className="leading-relaxed">
      {parseBlocks(text).map((b, i) =>
        b.kind === "h" ? <p key={i} className="font-semibold"><InlineText text={b.text} /></p>
        : b.kind === "p" ? <p key={i} className="whitespace-pre-line"><InlineText text={b.text} /></p>
        : b.kind === "ul" ? (
          <ul key={i} className="flex list-disc flex-col gap-1 pl-5 marker:text-secondary">
            {b.items.map((item, j) => <li key={j}><InlineText text={item} /></li>)}
          </ul>
        ) : (
          <ol key={i} className="flex list-decimal flex-col gap-1 pl-5 marker:text-secondary">
            {b.items.map((item, j) => <li key={j}><InlineText text={item} /></li>)}
          </ol>
        ),
      )}
    </VStack>
  );
}
