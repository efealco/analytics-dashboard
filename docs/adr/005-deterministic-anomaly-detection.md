# ADR-005: Deterministic anomaly detection in code, explanation by the model

## Status
Accepted

## Context
The "AI insights" panel needs to flag anomalous points in each series. An
LLM could do this directly by reading the data. Language models are poor at
reliable numeric comparison, and their answers vary between runs. For a
dashboard, a flagged point should be reproducible and testable.

## Decision
Detection is plain code in `features/ai-anomalies/model/detect.ts`. The model
is only asked to explain anomalies that were already found.

- **Method:** leave-one-out z-score. Each point is compared with the baseline
  formed by the other points in its series. Flag when |z| ≥ 2.5. Baseline
  needs at least 4 other points, and zero-variance series are skipped.
- **Why leave-one-out:** with a plain z-score, one extreme value inflates the
  standard deviation it is measured against. This hides real outliers in
  short series, which is the common case for dashboard periods.
- **Why the model only explains:** the prompt gives it the detected
  anomalies as JSON and tells it to use only those numbers. The explanation
  is labelled as explanation, and the anomaly list (the numbers themselves)
  is rendered from code, not from model text.

## Consequences

**Good:**
- Deterministic and unit-tested: the same data always produces the same
  flags.
- Cheap: the explanation call is small (effort `low`, 700 tokens max).
- Works in demo mode with no key, so the detection path is real in the demo.

**Bad:**
- A z-score is a simple statistic. It misses seasonality and trend changes.
  A seasonal decomposition would be the next step, and would still be code.
- The threshold (2.5) is a fixed choice. It is not tuned per metric.

## Alternatives considered
- **Ask the model to find anomalies.** Rejected: non-reproducible, and the
  model can invent points.
- **Plain z-score.** Rejected: masks outliers in short series (see the
  `leave-one-out` test).
- **Isolation forest or STL.** Overkill for a few points per series, and harder
  to explain to a reader.
