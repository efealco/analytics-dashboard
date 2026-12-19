import type { MetricSeries } from '@/entities/metric'
import type { ChannelRow, SummaryStats } from '@/entities/analytics'
import type { DateRangePreset } from '@/shared/lib/date-range'

/**
 * Compact, stable JSON for the model: rounded numbers, no whitespace, and a
 * fixed key order. The same data always serializes to the same string.
 */
export interface InsightsSnapshot {
  period: DateRangePreset
  summary: Pick<SummaryStats, 'totalVisitors' | 'totalRevenue' | 'totalSales' | 'bounceRate' | 'conversionRate' | 'vsLastPeriod'> | null
  metrics: Array<{
    name: string
    unit: string
    trend: MetricSeries['trend']
    changePercent: number
    first: { date: string; value: number }
    latest: { date: string; value: number }
    min: number
    max: number
    values: number[]
  }>
  channels: Array<Pick<ChannelRow, 'source' | 'visitors' | 'revenue' | 'sales' | 'conversion'>>
}

const round = (n: number) => Math.round(n * 100) / 100

export function buildInsightsSnapshot(input: {
  period: DateRangePreset
  metrics: readonly MetricSeries[]
  summary: SummaryStats | null
  channels: readonly ChannelRow[]
}): InsightsSnapshot {
  return {
    period: input.period,
    summary: input.summary
      ? {
          totalVisitors: input.summary.totalVisitors,
          totalRevenue: input.summary.totalRevenue,
          totalSales: input.summary.totalSales,
          bounceRate: round(input.summary.bounceRate),
          conversionRate: round(input.summary.conversionRate),
          vsLastPeriod: input.summary.vsLastPeriod,
        }
      : null,
    metrics: input.metrics
      .filter(series => series.points.length > 0)
      .map(series => {
        const values = series.points.map(p => p.value)
        const first = series.points[0]!
        const latest = series.points.at(-1)!
        return {
          name: series.name,
          unit: series.unit,
          trend: series.trend,
          changePercent: round(series.changePercent),
          first: { date: first.date, value: first.value },
          latest: { date: latest.date, value: latest.value },
          min: Math.min(...values),
          max: Math.max(...values),
          values,
        }
      }),
    channels: input.channels.map(row => ({
      source: row.source,
      visitors: row.visitors,
      revenue: row.revenue,
      sales: row.sales,
      conversion: row.conversion,
    })),
  }
}
