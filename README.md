# Analytics Dashboard

[![CI](https://github.com/efealco/analytics-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/efealco/analytics-dashboard/actions/workflows/ci.yml)

**[Live demo](https://efealco.github.io/analytics-dashboard/)** — runs entirely in the browser with MSW-mocked data.

<p align="center">
  <img src="./docs/img/img01.png" alt="Dashboard Screenshot" width="900"/>
  <br/>
  <em>Main dashboard view with dynamic widgets and filters</em>
</p>

A modular, scalable analytics dashboard built to demonstrate
senior frontend engineering patterns — not just working code,
but decisions that hold up at scale.

## Tech stack

| Concern         | Choice                        |
|-----------------|-------------------------------|
| Framework       | React 19 + TypeScript         |
| Build           | Vite                          |
| Server state    | TanStack Query                |
| UI state        | Zustand                       |
| Charts          | Recharts                      |
| Styling         | Tailwind CSS v4               |
| API mocking     | Mock Service Worker (MSW)     |
| Testing         | Vitest + React Testing Library, Playwright (e2e), axe (a11y) |
| AI              | Anthropic SDK (`claude-opus-5-5`), structured outputs, streaming |
| Architecture    | Feature-Sliced Design (FSD)   |

## Getting started

```bash
npm install
npm run dev       # start dev server with MSW active
npm run test      # run test suite in watch mode
npm run test:run  # single pass
npm run build     # type-check + production build
npm run lint      # ESLint
npm run e2e       # Playwright tests against the demo build
npm run eval:live # optional: run the AI eval against Claude with your key
```

Requires Node 22. Playwright needs a Chromium build once: `npm run e2e:install`.

## Architecture

This project uses **Feature-Sliced Design** — a layered architecture
where imports flow strictly downward:

```
app → pages → features → entities → shared
```

No layer may import from a layer above it. This makes the
dependency graph explicit and prevents circular imports.

```
src/
├── app/                  # providers, global config
├── features/             # user-facing capabilities
│   ├── date-range-filter/
│   ├── theme-toggle/
│   ├── ai-ask-data/      # natural language -> validated chart spec
│   ├── ai-insights/      # streaming narrative
│   ├── ai-anomalies/     # z-score detection + explanation
│   └── ai-settings/      # BYO key dialog
├── entities/             # domain types, schemas, API functions
│   ├── metric/
│   ├── analytics/
│   ├── dashboard/
│   └── ai/               # provider interface, demo + live providers
├── widgets/              # compound components, one per widget type
│   ├── kpi-card/
│   ├── line-chart/
│   ├── area-chart/
│   ├── bar-chart/
│   └── WidgetRenderer.tsx
├── shared/               # reusable across all layers
│   ├── api/
│   └── ui/
└── test/                 # MSW server, fixtures, helpers
```

## Key patterns

### Discriminated union widget system
Every widget type is a variant of `WidgetDefinition`. Adding a new
widget type produces compile errors in every unhandled switch —
impossible to forget a case.

### Zod validation at API boundaries
All API responses are parsed with Zod before entering the app.
Bad data from the server throws at the boundary, not silently
inside a component.

### Three-layer state architecture
- **TanStack Query** — server state, caching, background sync
- **Zustand** — global UI state (date range filter)
- **useState** — ephemeral local component state

### Query key factory
Centralised query keys prevent cache invalidation bugs and magic
strings scattered across the codebase.

### Compound components
`Widget.Header`, `Widget.Body`, `Widget.Loading`, `Widget.Empty`,
`Widget.Error` — explicit composition with no prop drilling.

## AI features

Three features sit on top of the dashboard data. Each one keeps the
deterministic part in code and uses the model for the part that needs language.

| Feature | What it does | Model's role |
|---|---|---|
| **Ask your data** | "Which channel converts best?" becomes a chart spec (chart type, metric, dimension, filters, date range, title, rationale). The spec is validated against the real metrics, then rendered with the same chart components. Pin charts to the dashboard. | Proposes the structured spec |
| **AI insights** | Streams a short narrative (trends, anomalies, actions) about the data on screen. Token usage shows in a dev footer. | Writes the narrative |
| **Anomalies** | Flags outliers with a leave-one-out z-score in code, then asks Claude to explain them. | Explains only |

![Ask your data rendering a chart from a question](./docs/img/ai-ask.png)

### Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Ask / Insights / Anomaly UI] --> Ask[askYourData]
    UI --> Ins[buildInsightsSnapshot]
    UI --> Det[detectAnomalies<br/>z-score, in code]
    Ask --> Val[validateChartSpec<br/>against catalog + channels]
    Ask --> P[AiProvider]
    Ins --> P
    Det --> P
    P -->|demo| Fix[Deterministic fixtures<br/>+ simulated streaming]
    P -->|live| SDK[Anthropic SDK<br/>claude-opus-5-5]
    Settings[(AI settings<br/>key in sessionStorage)] -.-> SDK
  end
  SDK -->|HTTPS, key in browser| API[(api.anthropic.com)]
  Data[MSW / API data] --> Ask
  Data --> Ins
  Data --> Det
```

### Demo mode vs live mode

- **Demo (default).** No key, no network calls to Anthropic. Answers come
  from deterministic fixtures with simulated streaming. The schema and
  catalog checks still run, so the demo exercises the same code path as live.
  The public GitHub Pages site runs in this mode.
- **Live.** Open **AI: Demo** in the header, choose **Live**, and paste your
  Anthropic API key. The key is kept in `sessionStorage` only: it is cleared
  when the tab closes and is never bundled or committed. Requests go directly
  from your browser to `api.anthropic.com`, so use a key with a spend limit.

No API key is bundled or stored in this repository.

### Evals

`evals/ask-your-data.cases.json` holds 13 questions with the chart-spec
fields each should produce.

- `npm run test:run` runs them against the demo provider in CI. It checks the
  schema and catalog validity of every answer, and the expected fields.
- `ANTHROPIC_API_KEY=sk-ant-... npm run eval:live` runs them against Claude.
  This makes billed calls, so it is skipped without a key and is not part of
  CI.

Design decisions are in [ADR-004](./docs/adr/004-ai-integration.md) (provider
abstraction, BYO key, structured outputs, cost and latency) and
[ADR-005](./docs/adr/005-deterministic-anomaly-detection.md) (why the math stays
in code).

## Accessibility and theming

- Every chart is exposed as a labelled image with a plain-language summary,
  and each has a **View data table** fallback with the same numbers.
- Light, dark, and automatic theme (follows `prefers-color-scheme`). The
  header button cycles through them.
- Responsive layout: the sidebar becomes a top bar on narrow screens.
- The e2e suite runs axe (WCAG 2.0/2.1 A and AA) in light and dark themes.

## Testing strategy

Tests are structured in three levels:

| Level       | Files                        | What it covers              |
|-------------|------------------------------|-----------------------------|
| Unit        | `utils.test.ts`              | Pure transform functions     |
| Unit        | `useDashboardStore.test.ts`  | Zustand store logic          |
| Component   | `KpiWidget.test.tsx`         | Widget rendering + states    |
| Component   | `ChartView`, `AskYourData`   | Accessible charts, AI UI states |
| Integration | `dashboard.integration.test` | Filter → widget data flow    |
| Unit        | `live-provider.test.ts`      | SDK call shape with a fake client (no network) |
| Eval        | `evals/*.eval.test.ts`       | Offline AI eval over 13 cases |
| E2E         | `e2e/dashboard.spec.ts`      | Demo build: data, AI flows, theme, mobile, axe |

MSW intercepts all network requests in both the browser (dev)
and Node (test) environments — no module mocking required.

## Architecture decisions

See [`docs/adr/`](./docs/adr/) for the reasoning behind key choices:

- [ADR-001](./docs/adr/001-feature-sliced-design.md) — Feature-Sliced Design over Atomic Design
- [ADR-002](./docs/adr/002-state-layers.md) — Three-layer state architecture
- [ADR-003](./docs/adr/003-msw-for-mocking.md) — MSW over module mocking
- [ADR-004](./docs/adr/004-ai-integration.md) — AI integration: providers, BYO key, structured outputs
- [ADR-005](./docs/adr/005-deterministic-anomaly-detection.md) — Deterministic anomaly detection, model explains