import { describe, it, expect } from 'vitest'
import { validateChartSpec, chartSpecSchema } from './chart-spec'
import type { ChartSpec } from './chart-spec'

const CHANNELS = ['Github.com', 'Facebook', 'Dev.to']

const base: ChartSpec = {
  chartType: 'line',
  metric: 'revenue',
  dimension: 'date',
  filters: { channels: [] },
  dateRange: '30d',
  title: '  Revenue  ',
  rationale: ' Shows the trend. ',
}

describe('chartSpecSchema', () => {
  it('rejects metrics outside the catalog', () => {
    const result = chartSpecSchema.safeParse({ ...base, metric: 'profit' })
    expect(result.success).toBe(false)
  })

  it('rejects unknown chart types and date ranges', () => {
    expect(chartSpecSchema.safeParse({ ...base, chartType: 'pie' }).success).toBe(false)
    expect(chartSpecSchema.safeParse({ ...base, dateRange: '1y' }).success).toBe(false)
  })

  it('accepts a well-formed spec', () => {
    expect(chartSpecSchema.safeParse(base).success).toBe(true)
  })
})

describe('validateChartSpec', () => {
  it('accepts a valid date chart and trims title and rationale', () => {
    const result = validateChartSpec(base, CHANNELS)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.spec.title).toBe('Revenue')
      expect(result.spec.rationale).toBe('Shows the trend.')
    }
  })

  it('falls back to the metric label when the title is blank', () => {
    const result = validateChartSpec({ ...base, title: '   ' }, CHANNELS)
    expect(result.ok && result.spec.title).toBe('Revenue')
  })

  it('rejects a date metric asked for by channel', () => {
    const result = validateChartSpec({ ...base, dimension: 'channel', chartType: 'bar' }, CHANNELS)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues[0]).toMatch(/not available by channel/)
  })

  it('rejects a chart type the dimension cannot show', () => {
    const result = validateChartSpec({ ...base, chartType: 'bar' }, CHANNELS)
    expect(result.ok).toBe(false)
  })

  it('normalises channel names case-insensitively and rejects unknown ones', () => {
    const ok = validateChartSpec(
      { ...base, metric: 'channel_sales', dimension: 'channel', chartType: 'bar', filters: { channels: ['facebook'] } },
      CHANNELS,
    )
    expect(ok.ok && ok.spec.filters.channels).toEqual(['Facebook'])

    const bad = validateChartSpec(
      { ...base, metric: 'channel_sales', dimension: 'channel', chartType: 'bar', filters: { channels: ['Myspace'] } },
      CHANNELS,
    )
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.issues).toEqual(['unknown channel "Myspace"'])
  })

  it('rejects channel filters on a date chart', () => {
    const result = validateChartSpec({ ...base, filters: { channels: ['Facebook'] } }, CHANNELS)
    expect(result.ok).toBe(false)
  })
})
