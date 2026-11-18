"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { ArrowUpIcon, ChatsCircleIcon, SparkleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Kbd } from "@astryxdesign/core/Kbd";
import { List, ListItem } from "@astryxdesign/core/List";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { useNotify } from "@/hooks/use-notify";
import { PageHeader } from "@/components/site/page-header";
import { MessageText } from "@/components/advisor/message-text";
import { portfolioQuery } from "@/lib/queries";
import { changeChatMode, startChat, streamChat, type ChatStart } from "@/lib/queries/advisor";
import { CHAT_MODES, messageSchema, type ChatMode, type MessageInput } from "@/lib/schemas/advisor";
import { formatMoneyShort } from "@/lib/portfolio";

type Message = { id: number; role: "user" | "assistant" | "note"; content: string; pending?: boolean; error?: boolean };

// The old chat page's quick starts; replaced by the server's per-mode suggestions once a session exists.
const QUICK_STARTS = [
  "What does a typical app rationalization initiative look like? Walk me through the process.",
  "How do you score applications using the 7-dimension model? Explain each dimension.",
  "What is the TIME framework and how should I use it to categorize my applications?",
  "Help me build a business case for application rationalization. What ROI can I expect?",
];

let seq = 0;
const nextId = () => ++seq;
// Flask keeps chat sessions in memory; a restart or a missing cookie loses them.
const isSessionLost = (msg: string) => /session/i.test(msg);

export function AdvisorView({ id }: { id: string }) {
  const { data: portfolio } = useSuspenseQuery(portfolioQuery(id));
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(QUICK_STARTS);
  const [mode, setMode] = useState<ChatMode>("general");
  const [streaming, setStreaming] = useState(false);
  const notify = useNotify();
  const session = useRef<Promise<ChatStart> | null>(null);
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const viewport = scroller.current;
    viewport?.scrollTo({ top: viewport.scrollHeight });
  }, [messages]);

  const patch = (msgId: number, fn: (m: Message) => Message) => setMessages((ms) => ms.map((m) => (m.id === msgId ? fn(m) : m)));
  const resetSession = () => {
    session.current = null;
    setMode("general");
  };
  const ensureSession = () =>
    (session.current ??= startChat(id, portfolio.organization).then(
      (s) => {
        setSuggestions(s.suggested_prompts);
        return s;
      },
      (e) => {
        session.current = null;
        throw e;
      },
    ));

  async function send(text: string) {
    const replyId = nextId();
    setMessages((ms) => [...ms, { id: nextId(), role: "user", content: text }, { id: replyId, role: "assistant", content: "", pending: true }]);
    setStreaming(true);
    const ac = new AbortController();
    abort.current = ac;
    const fail = (msg: string) => {
      patch(replyId, (m) => ({ ...m, content: msg, error: true }));
      if (isSessionLost(msg)) resetSession();
    };
    try {
      await ensureSession();
      await streamChat(text, ac.signal, (e) => {
        if (e.type === "token") patch(replyId, (m) => ({ ...m, content: m.content + e.content }));
        else if (e.type === "done") setSuggestions((s) => e.suggested_prompts ?? s);
        else fail(e.content);
      });
    } catch (e) {
      if (!ac.signal.aborted) fail(e instanceof Error ? e.message : "The advisor did not answer.");
    } finally {
      patch(replyId, (m) => ({ ...m, pending: false }));
      setStreaming(false);
      requestAnimationFrame(() => input.current?.focus());
    }
  }

  const modeChange = useMutation({
    mutationFn: async (next: ChatMode) => {
      await ensureSession();
      return changeChatMode(next);
    },
    onSuccess: (r, next) => {
      setMode(next);
      setSuggestions(r.suggested_prompts);
      setMessages((ms) => [...ms, { id: nextId(), role: "note", content: `Switched to ${CHAT_MODES.find((m) => m.value === next)?.label}` }]);
    },
    onError: (e) => {
      notify.error("Could not switch mode", e.message);
      if (isSessionLost(e.message)) resetSession();
    },
  });

  const form = useForm({
    defaultValues: { message: "" } as MessageInput,
    // No onBlur check: disabling the textarea while streaming blurs it, which would flag the empty box.
    validators: { onChange: messageSchema, onSubmit: messageSchema },
    onSubmit: ({ value, formApi }) => {
      formApi.reset();
      void send(messageSchema.parse(value).message);
    },
  });

  const shownMode = modeChange.isPending ? modeChange.variables : mode;

  return (
    <>
      <PageHeader
        title="Advisor"
        crumbs={[{ label: "Portfolios", href: "/portfolios" }, { label: portfolio.name, href: `/portfolios/${id}` }, { label: "Advisor" }]}
        lede={`${portfolio.total_applications} applications · ${formatMoneyShort(portfolio.total_cost)} a year · in context`}
        actions={
          <Selector
            label="Conversation mode"
            isLabelHidden
            width="13rem"
            startIcon={modeChange.isPending ? <Spinner size="sm" /> : <ChatsCircleIcon aria-hidden />}
            options={CHAT_MODES.map((m) => ({ value: m.value, label: m.label }))}
            value={shownMode}
            onChange={(v) => modeChange.mutate(v as ChatMode)}
            isDisabled={streaming || modeChange.isPending}
          />
        }
      />

      <Grid gap={6} align="start" className="lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card padding={0} className="overflow-hidden">
          <ScrollableArea ref={scroller} label="Conversation" height="max(20rem, calc(100dvh - 25rem))" data-lenis-prevent>
            {messages.length === 0 ? (
              <EmptyState
                className="py-24"
                icon={<SparkleIcon className="size-8" />}
                title={`Ask about ${portfolio.name}`}
                description="Scores, TIME categories and costs for every application are already in context."
              />
            ) : (
              <VStack as="ol" gap={6} padding={6} role="log" aria-busy={streaming} aria-label="Conversation">
                {messages.map((m) =>
                  m.role === "note" ? (
                    <li key={m.id} className="text-center text-xs text-secondary">{m.content}</li>
                  ) : m.role === "user" ? (
                    <li key={m.id} className="ml-auto max-w-4/5 rounded-2xl rounded-br-sm bg-accent px-4 py-2.5 whitespace-pre-wrap text-on-accent">
                      {m.content}
                    </li>
                  ) : (
                    <li key={m.id} className="flex max-w-11/12 gap-3">
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-muted text-secondary">
                        <SparkleIcon aria-hidden className="size-4" />
                      </span>
                      <VStack className="min-w-0 flex-1 pt-0.5">
                        {m.error ? (
                          <HStack gap={2} className="items-start text-error"><WarningCircleIcon aria-hidden className="mt-0.5 size-4 shrink-0" /><Text as="p" color="inherit">{m.content}</Text></HStack>
                        ) : m.content ? (
                          <MessageText text={m.content} />
                        ) : m.pending ? (
                          <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Thinking</Text></HStack>
                        ) : (
                          <Text as="p" color="secondary">No answer came back. Try again.</Text>
                        )}
                      </VStack>
                    </li>
                  ),
                )}
              </VStack>
            )}
          </ScrollableArea>

          <form
            noValidate
            className="border-t border-border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit();
            }}
          >
            <form.Field name="message">
              {(field) => {
                const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <VStack gap={2}>
                    <TextArea
                      ref={input}
                      label="Message"
                      isLabelHidden
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(v) => field.handleChange(v)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          void form.handleSubmit();
                        }
                      }}
                      placeholder="Ask about costs, TIME categories, risks or a roadmap"
                      isDisabled={streaming}
                      rows={2}
                      status={invalid ? { type: "error", message: field.state.meta.errors.map((e) => e?.message).filter(Boolean).join(", ") } : undefined}
                    />
                    <HStack gap={2} vAlign="center">
                      <Text size="xsm" color="secondary" className="max-sm:hidden">
                        <Kbd keys="enter" /> to send, <Kbd keys="shift+enter" /> for a new line
                      </Text>
                      <IconButton type="submit" variant="primary" size="sm" label="Send" icon={<ArrowUpIcon weight="bold" />} isLoading={streaming} className="ml-auto rounded-full" />
                    </HStack>
                  </VStack>
                );
              }}
            </form.Field>
          </form>
        </Card>

        <Card padding={4}>
          <VStack gap={3}>
            <Heading level={2} className="text-title">Suggested</Heading>
            <List density="compact" edge="outset">
              {suggestions.map((s) => (
                <ListItem key={s} isDisabled={streaming} onClick={() => void send(s)} label={<Text size="sm">{s}</Text>} />
              ))}
            </List>
          </VStack>
        </Card>
      </Grid>
    </>
  );
}
