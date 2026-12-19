# ADR-004: AI integration (provider abstraction, bring-your-own key)

## Status
Accepted

## Context
The dashboard is a static site on GitHub Pages. It has no backend, so it
cannot hold an API key. It should still show real AI features, and the public
demo must work for anyone without a key. The AI code has to be testable
without network access.

## Decision

**Two providers behind one interface** (`src/entities/ai`):

- `createDemoProvider`: the default. No network. Each feature supplies a
  deterministic fixture (`demo()`), and the provider simulates latency and
  streaming. Structured output goes through the same zod schema as live, so
  demo mode exercises the real validation path.
- `createLiveProvider(key)`: the official `@anthropic-ai/sdk`, model
  `claude-opus-5-5`, created with `dangerouslyAllowBrowser: true`. It is only
  created when the visitor has pasted a key.

**Bring-your-own key.** The key is stored in `sessionStorage` only (cleared
when the tab closes). It is never written to `localStorage`, committed or
bundled. Requests go directly to `api.anthropic.com`. The settings dialog says
so, and recommends a key with a spend limit because the key is visible to the
browser.

**Structured outputs for "Ask your data".** `messages.parse` with
`output_config.format = zodOutputFormat(chartSpecSchema)`. The metric and
date-range fields are zod enums, so the model cannot invent metrics. The app
then runs `validateChartSpec` against the real channel list and dimension
rules, and turns failures into an `invalid-spec` error instead of rendering
nonsense.

**Streaming for insights.** `messages.stream(...).on('text')` plus
`finalMessage()`. The provider reads `stop_reason` before the content:
`refusal` raises `refused`, and `max_tokens` on structured output raises
`truncated`. For streamed text, a `max_tokens` stop shows a notice and keeps the
partial text.

**Prompt caching.** Each request has the stable instructions first, as a
`system` text block with `cache_control: ephemeral`. The per-call content
(question, serialized data) comes after it. The prefix is byte-stable, since
the catalog and channel list are built from constants. Caching only engages
once the prefix reaches the model's minimum cacheable length. The UI shows
`cache_read_input_tokens` and `cache_creation_input_tokens` in the dev footer
so this is visible.

**Effort and limits (cost and latency).**

| Feature               | effort | max_tokens | Why                                             |
|-----------------------|--------|------------|-------------------------------------------------|
| ask-your-data         | low    | 1024       | Short structured answer, latency matters most   |
| insights              | medium | 1200       | Narrative needs some reasoning                  |
| anomaly-explanation   | low    | 700        | Explains numbers already computed in code       |

`thinking` is never set (Opus 5.5 keeps it on; `disabled` and `budget_tokens`
return 400). `temperature` and prefill are not used.

**Failure modes.** The SDK's typed exceptions map to `AiErrorKind`
(`auth`, `rate-limit`, `network`, `bad-request`, `aborted`, ...), never by
matching message strings. Each kind has short user-facing copy. Errors never
show raw SDK messages, because those can echo request details.

## Consequences

**Good:**
- The public demo works with no key and no network. The UI is identical in
  both modes.
- Everything above the provider is unit-tested with an injected fake client.
  No test makes a real call.
- The model's output is always validated against code-owned rules.

**Bad:**
- The key sits in the browser. Anyone with the page open in that tab can read
  it from the DOM or the network tab. This is accepted for a portfolio demo
  and documented in the UI. A production app would use a server-side proxy.
- Live answers are not reproduced in CI. The offline eval (`evals/`) covers
  the pipeline. `npm run eval:live` checks the real model when a key is
  available.

## Alternatives considered
- **Serverless proxy** (Cloudflare Worker, Vercel function). Keeps the key
  private, but adds infrastructure and breaks the static GitHub Pages demo.
  Possible later behind the same `AiProvider` interface.
- **Client-side JSON parsing instead of structured outputs.** Rejected: the
  schema guarantees the shape up front, so the app does not need to recover
  from prose.
- **Tool use for the chart spec.** Equivalent for this case, but structured
  outputs are a simpler single-turn contract.
