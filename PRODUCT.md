# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Frontend (decided 2026-11-18): Next.js 16 App Router in `frontend/` (TypeScript, cacheComponents), the Astryx design system (theme `rationalize`; replaced shadcn/ui on 2026-11-18) with Tailwind 4 through its token bridge, TanStack Query for all data fetching and mutations, Lenis smooth scroll on every page, anime.js for count-ups and reveals (both off under reduced motion). Fonts: Bricolage Grotesque (display) + Poppins (UI).
Backend today: Flask 3 API (`web/app.py`), SQLAlchemy on SQLite locally / Postgres on Render. Pages not yet rebuilt in Next.js are served by Flask through fallback rewrites in `frontend/next.config.ts`.
Backend direction (user, 2026-11-18): Rust + Go, possibly keeping Python. Not started; Rust toolchain not installed.
Hosting: undecided.
Code requirement (user): modular, production-grade; shared values such as page margins, colours and type live in one tokens file so one edit changes every screen.

## Users

Two equal audiences, one product:

- **Government IT**: county and state CIOs and IT portfolio analysts (examples in seed data: county governments, state agencies) rationalizing their own agency's applications.
- **Enterprise IT**: corporate CIOs and enterprise architects rationalizing a company's application estate.

Job: take an inventory of hundreds of applications, decide for each one whether to invest, tolerate, migrate or eliminate, and justify the decision with cost, risk and compliance evidence to leadership, boards or councils.

## Product Purpose

Score every application in a portfolio, classify it with the TIME framework (Tolerate, Invest, Migrate, Eliminate), recommend an action, and show what that action does to cost, risk, compliance and the roadmap.

Right now the product must be demo-ready to win clients in a meeting; it then grows into the daily tool analysts work in.

## Positioning

Not decided by the user yet. Mechanisms the code supports: one scoring model feeding TIME classification, recommendations, what-if simulation, roadmap, risk, compliance and benchmark views; a government edition with government-specific scoring dimensions (mission criticality, citizen impact, interoperability) and frameworks (CJIS, FISMA, StateRAMP, TX-RAMP); a Claude-powered advisor chat.

## Operating Context

- Portfolio > applications. Each application is scored 0 to 10 on business value, tech health, security and strategic fit, plus annual cost ($), usage (users) and redundancy (0/1).
- Analysis produces a composite score, a TIME category and an action: Retain, Invest, Maintain, Tolerate, Migrate, Consolidate, Retire, Immediate Action Required.
- Module views on an analyzed portfolio: Results, Costs (TCO and savings), Compliance (SOX, PCI-DSS, HIPAA, GDPR, CJIS, FISMA, StateRAMP, TX-RAMP), What-If (retire, modernize, consolidate, combined), Roadmap, Risk, Benchmark, Advisor chat.
- Typical use: an analyst builds the portfolio, runs analysis, then walks a CIO, board or council through findings.

## Capabilities and Constraints

- Enterprise scoring weights: business value 25%, tech health 20%, cost 15%, usage 15%, security 10%, strategic fit 10%, redundancy 5%. TIME thresholds: 6.0 on both business value and technical quality.
- Government scoring engine exists in `src/rationalization/gov_scoring_engine.py` but `web/app.py` does not use it yet.
- Advisor chat needs `ANTHROPIC_API_KEY`; without it, it returns canned fallback replies.
- Undecided: accessibility standard (Section 508 / WCAG 2.1 AA is common in US public-sector procurement but not confirmed), printable reports, self-hosted assets for locked-down networks.

## Evidence on Hand

- Demo data: 7-app enterprise portfolio in `POST /api/demo/create` (`web/app.py`), county-government portfolio in `scripts/seed_gov_demo.py`.
- No real customers, testimonials, case studies, pricing or measured outcomes. Do not fabricate them.

## Product Principles

1. Every recommendation shows its reasons: the scores and rules behind a TIME category are always one step away.
2. Built for the room: findings must read clearly when projected for leadership, not only on an analyst's screen.
3. One model, many lenses: cost, risk, compliance and roadmap are views of the same scored portfolio, never separate tools.
4. Government and enterprise are equals: terminology and frameworks switch with the edition; neither feels bolted on.
