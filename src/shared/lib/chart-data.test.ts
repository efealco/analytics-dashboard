import { describe, it, expect } from 'vitest'
import { seriesToChartData, getSeriesColor, formatAxisDate } from './chart-data'

const revenue = {
  name: 'Revenue',
  points: [
    { date: '2024-01-01', value: 100 },
    { date: '2024-02-01', value: 200 },
  ],
}

describe('seriesToChartData', () => {
  it('returns an empty array for no series', () => {
    expect(seriesToChartData([])).toEqual([])
  })

  it('flattens a single series into date-keyed rows', () => {
    expect(seriesToChartData([revenue])).toEqual([
      { date: '2024-01-01', Revenue: 100 },
      { date: '2024-02-01', Revenue: 200 },
    ])
  })

  it('merges multiple series on the first series date spine', () => {
    const users = {
      name: 'Users',
      points: [
        { date: '2024-01-01', value: 10 },
        { date: '2024-02-01', value: 20 },
      ],
    }
    expect(seriesToChartData([revenue, users])).toEqual([
      { date: '2024-01-01', Revenue: 100, Users: 10 },
      { date: '2024-02-01', Revenue: 200, Users: 20 },
    ])
  })
})

describe('getSeriesColor', () => {
  it('cycles through the palette', () => {
    expect(getSeriesColor(0)).toBe('var(--chart-1)')
    expect(getSeriesColor(6)).toBe('var(--chart-1)')
  })
})

describe('formatAxisDate', () => {
  it('formats an ISO date as month and two-digit year', () => {
    expect(formatAxisDate('2024-03-01')).toMatch(/^Mar 24$/)
  })
})
