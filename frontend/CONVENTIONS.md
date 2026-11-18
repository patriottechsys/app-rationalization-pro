# Frontend conventions

How every screen in `frontend/` is built. Follow these when adding or migrating a page.
The Applications page is the reference implementation:
`src/app/(app)/portfolios/[id]/applications/page.tsx` and `src/components/applications/`.

## Stack

Next.js 16 App Router (TypeScript, `cacheComponents` on), the Astryx design system
(`@astryxdesign/core`, theme `rationalize`), Tailwind 4 through the Astryx token bridge, TanStack Query
for all data, TanStack Form + Zod for all input, Recharts through `src/components/charts/chart.tsx`,
Phosphor icons, Lenis and anime.js for motion. The backend is the Flask JSON API in `web/app.py`,
reached through `/api/*` (rewritten in `next.config.ts`).

Node 22.13 or newer (`.nvmrc`): Astryx's server rendering and its CLI need it. The Astryx rules live in
`AGENTS.md`; read a component's props with `npx astryx component <Name>` before using it.

## Where things live

| What | Where |
|---|---|
| Colours, fonts, corners, shadows, TIME colours | Astryx theme: `themes/rationalize/` (change with `npx astryx experimental theme editor set rationalize ...`) |
| Page margins and display type roles | `src/app/globals.css` (the cascade-layer order is `src/app/layers.css`) |
| Portfolio modules (nav, URLs, Flask fallback) | `src/config/modules.ts` |
| Query keys and options | `src/lib/queries.ts` (shared) and `src/lib/queries/<module>.ts` (per module) |
| Zod schemas for input | `src/lib/schemas.ts` (shared) and `src/lib/schemas/<module>.ts` (per module) |
| API types | `src/lib/api-types.ts` (shared) or the module's query file |
| Shared UI | Astryx components, `src/components/site/`, `src/components/charts/` |
| A module's UI | `src/components/<module>/` |
| A module's route | `src/app/(app)/portfolios/[id]/<slug>/page.tsx` |

## Data flow (every portfolio page)

1. The route file is a server component. It renders `<Suspense>` and resolves `params` inside it
   (`params.then(({ id }) => <Data id={id} />)`).
2. `Data` creates `serverQueryClient()`, awaits the portfolio with `api.portfolio(id)` (calling
   `notFound()` on a 404), seeds it with `setQueryData`, starts the other queries with
   `void qc.query({ ...someQuery(id), queryFn: () => serverFetch(...) }).catch(noop)` and returns
   `<HydrationBoundary state={dehydrateAll(qc)}>`. Do not await those other queries; they stream.
3. The view is a client component that reads data with `useSuspenseQuery(someQuery(id))`.
4. Query options use `queryOptions` with keys under `["portfolios", id, "<module>", ...]` so a
   portfolio-wide invalidation reaches them. The browser `queryFn` uses `getJson(path, signal)` from
   `src/lib/http.ts`. On the server, override `queryFn` with an absolute-URL fetch (see `src/lib/api.ts`).
5. Writes use `useMutation` with `useNotify()` (`src/hooks/use-notify.ts`, Astryx toasts) for success and failure, and invalidate
   `keys.portfolio(id)` (plus `keys.portfolios` if totals change). Return the invalidation promise so the
   button stays busy until fresh data lands.

## Input

- Every input is validated with a Zod schema. Forms use TanStack Form with the schema as
  `validators: { onBlur: schema, onSubmit: schema }` and Astryx inputs (`TextInput`, `NumberInput`,
  `Selector`, `TextArea`, `CheckboxInput`, `Switch`), controlled with `value` + `onChange`, errors through
  their status props.
- Numbers: `NumberInput`; scores 0 to 10 use `Slider`.
- Show errors after the field is touched (`isTouched && !isValid`).
- Client validation is UX only. The backend must validate as well.

## UI

- Astryx components for everything they cover (layout too: `VStack`, `HStack`, `Grid`, `Card`,
  `Section`). Dense data as rows (`Table`, `List`/`ListItem`); `Badge` only for counts, `Token` or
  `StatusDot` for status. Do not hand-roll an element Astryx provides, and do not install another UI kit.
- The app frame is `AppShell` + `TopNav` (`src/app/(app)/layout.tsx`, `src/components/site/headers.tsx`).
- Page header: `PageHeader` with breadcrumbs (Portfolios > portfolio name > page).
- Empty, loading and error states: `EmptyState`; `Skeleton` in the shape of the content; error boundaries
  already exist per segment.
- Icons: Phosphor, passed to Astryx through `icon={<XIcon />}`. Any file without `"use client"` (pages,
  server components) must import from `@phosphor-icons/react/ssr`. The main `@phosphor-icons/react` entry
  uses React context and crashes server components; use it only in `"use client"` files.
- Typography: `font-display` with `text-display-1/2/3` for headings, `text-stat*` for figures,
  `text-title` for card titles, `text-lede` for intro lines, `text-label` for small labels.
- Colour: Astryx tokens only (`text-primary`, `text-secondary`, `bg-surface`, `bg-muted`,
  `border-border`, `bg-accent`...). The four TIME colours (`--invest`, `--tolerate`, `--migrate`,
  `--eliminate`, utilities `text-invest`, `bg-invest-soft`...) are the only hues and always mean the TIME
  category. Never write raw hex or px in components; `style` only for values computed from data.
- Avoid: rows of identical cards, eyebrow labels above headings, giant-number "hero metric" strips,
  gradient text, coloured left borders thicker than 1px, decorative motion.

## Charts

- Use `ChartContainer` from `src/components/charts/chart.tsx` with a `ChartConfig` (TIME charts reuse `timeChartConfig` from
  `src/components/charts/time-config.ts`), `ChartTooltip` with a rich custom `content`, and
  `ChartLegend` or a `ToggleButtonGroup` to filter series. Every chart needs a hover tooltip and an active
  state (`activeBar`, `activeShape` or `activeDot`).
- Load charts lazily: `next/dynamic(() => import(...), { ssr: false, loading: () => <Skeleton /> })`.
- Colours come from `var(--color-<key>)` set by `ChartContainer`, which reads the config.

## Verify before calling a page done

```bash
npm run typecheck && npm run lint && npm test
curl -s -o /dev/null -w "%{http_code}" http://localhost:3100/portfolios/<id>/<slug>   # 200
```

Then look at it in a real browser (`agent-browser --headed`; headless Chrome on macOS does not run
`requestAnimationFrame`). Flip `migrated: true` for the module in `src/config/modules.ts` so Next.js
serves the page instead of Flask.
