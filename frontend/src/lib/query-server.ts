import "server-only";
import { defaultShouldDehydrateQuery, dehydrate, QueryClient } from "@tanstack/react-query";

/** One QueryClient per server render: never shared between requests. */
export const serverQueryClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

/** Dehydrates finished and still-pending queries, so streamed prefetches resolve on the client. */
export const dehydrateAll = (qc: QueryClient) =>
  dehydrate(qc, {
    shouldDehydrateQuery: (q) => defaultShouldDehydrateQuery(q) || q.state.status === "pending",
    // Next.js already redacts server errors in production; double redaction hides useful messages in development.
    shouldRedactErrors: () => false,
  });
