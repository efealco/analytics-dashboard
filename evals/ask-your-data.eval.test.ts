/**
 * Offline eval for "Ask your data". Runs the demo provider against the
 * cases in ask-your-data.cases.json. It checks that every answer passes the
 * structured schema and catalog validation, and that the expected fields
 * match. It runs in CI. For the live model, see evals/run-live.ts.
 */
import { describe, it, expect } from 'vitest'
import cases from './ask-your-data.cases.json'
import { askYourData } from '@/features/ai-ask-data/model/ask'
import { chartSpecSchema } from '@/features/ai-ask-data/model/chart-spec'
import { createDemoProvider } from '@/entities/ai'
import { channelFixtures } from '@/test/mocks/fixtures/analytics'

const CHANNEL_NAMES = channelFixtures.map(row => row.source)

interface EvalCase {
  question: string
  expect: {
    chartType?: string
    metric?: string
    dimension?: string
    dateRange?: string
    channels?: string[]
  }
}

const provider = createDemoProvider({ latencyMs: 0, chunkDelayMs: 0 })

describe('ask-your-data eval (demo provider)', () => {
  it('has at least 10 cases', () => {
    expect(cases.cases.length).toBeGreaterThanOrEqual(10)
  })

  for (const testCase of cases.cases as EvalCase[]) {
    it(`"${testCase.question}"`, async () => {
      const { spec } = await askYourData({
        question: testCase.question,
        channelNames: CHANNEL_NAMES,
        provider,
      })

      // Schema validity: the final spec must parse against the public schema.
      expect(chartSpecSchema.safeParse(spec).success).toBe(true)

      const { expect: want } = testCase
      if (want.chartType) expect(spec.chartType).toBe(want.chartType)
      if (want.metric) expect(spec.metric).toBe(want.metric)
      if (want.dimension) expect(spec.dimension).toBe(want.dimension)
      if (want.dateRange) expect(spec.dateRange).toBe(want.dateRange)
      if (want.channels) expect([...spec.filters.channels].sort()).toEqual([...want.channels].sort())
      expect(spec.rationale.length).toBeGreaterThan(0)
    })
  }
})
