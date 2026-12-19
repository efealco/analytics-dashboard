import { describe, it, expect, beforeEach } from 'vitest'
import { usePinnedCharts, specKey } from './pinned-store'
import type { ValidChartSpec } from './chart-spec'

const spec: ValidChartSpec = {
  chartType: 'line', metric: 'revenue', dimension: 'date', filters: { channels: [] },
  dateRange: 'all', title: 'Revenue over time', rationale: 'Trend.',
}

describe('usePinnedCharts', () => {
  beforeEach(() => {
    localStorage.clear()
    usePinnedCharts.setState({ charts: [] })
  })

  it('pins a chart once even if pinned twice', () => {
    usePinnedCharts.getState().pin(spec)
    usePinnedCharts.getState().pin({ ...spec, title: 'Different title, same query' })
    expect(usePinnedCharts.getState().charts).toHaveLength(1)
  })

  it('unpins by id', () => {
    usePinnedCharts.getState().pin(spec)
    const [chart] = usePinnedCharts.getState().charts
    usePinnedCharts.getState().unpin(chart!.id)
    expect(usePinnedCharts.getState().charts).toHaveLength(0)
  })

  it('persists pinned charts to localStorage', () => {
    usePinnedCharts.getState().pin(spec)
    expect(localStorage.getItem('analytics-pinned-charts')).toContain('Revenue over time')
  })

  it('identifies a spec by its query, not its title', () => {
    expect(specKey(spec)).toBe(specKey({ ...spec, title: 'other' }))
    expect(specKey(spec)).not.toBe(specKey({ ...spec, dateRange: '7d' }))
  })
})
