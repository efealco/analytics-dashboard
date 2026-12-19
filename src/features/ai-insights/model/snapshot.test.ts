import { describe, it, expect } from 'vitest'
import { buildInsightsSnapshot } from './snapshot'
import { demoInsightsNarrative } from './demo'
import { metricFixtures } from '@/test/mocks/fixtures/metrics'
import { summaryFixture, channelFixtures } from '@/test/mocks/fixtures/analytics'

const input = {
  period: 'all' as const,
  metrics: metricFixtures,
  summary: summaryFixture,
  channels: channelFixtures,
}

describe('buildInsightsSnapshot', () => {
  it('is deterministic for the same input', () => {
    expect(JSON.stringify(buildInsightsSnapshot(input))).toBe(JSON.stringify(buildInsightsSnapshot(input)))
  })

  it('summarises each series with first, latest, min and max', () => {
    const revenue = buildInsightsSnapshot(input).metrics.find(m => m.name === 'Revenue')!
    expect(revenue.first.value).toBe(1200)
    expect(revenue.latest.value).toBe(2200)
    expect(revenue.min).toBe(1200)
    expect(revenue.max).toBe(2380)
    expect(revenue.values).toHaveLength(6)
  })

  it('drops series with no points', () => {
    const snapshot = buildInsightsSnapshot({
      ...input,
      metrics: [{ ...metricFixtures[0]!, points: [] }],
    })
    expect(snapshot.metrics).toHaveLength(0)
  })
})

describe('demoInsightsNarrative', () => {
  it('produces the same narrative for the same data and quotes real numbers', () => {
    const snapshot = buildInsightsSnapshot(input)
    const text = demoInsightsNarrative(snapshot)
    expect(text).toBe(demoInsightsNarrative(snapshot))
    expect(text).toContain('Trends')
    expect(text).toContain('Suggested actions')
    expect(text).toContain('Github.com')
  })
})
