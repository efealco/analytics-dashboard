/** Minimal structural type so chart helpers stay independent of any entity. */
export interface ChartableSeries {
  name: string
  points: ReadonlyArray<{ date: string; value: number }>
}

export type ChartRow = Record<string, string | number>

/**
 * Recharts expects a flat array of objects where each key is a series name
 * and each value is the data point value, aligned on the first series' dates.
 *
 * Input:  [{ name: 'Revenue', points: [{ date, value }] }]
 * Output: [{ date: '2024-01', Revenue: 1200 }]
 */
export function seriesToChartData(seriesList: readonly ChartableSeries[]): ChartRow[] {
  const spine = seriesList[0]?.points
  if (!spine) return []

  return spine.map((point, i) => {
    const row: ChartRow = { date: point.date }
    for (const series of seriesList) {
      const p = series.points[i]
      if (p !== undefined) row[series.name] = p.value
    }
    return row
  })
}

const PALETTE = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)',
  'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)',
]

export function getSeriesColor(index: number): string {
  return PALETTE[index % PALETTE.length] ?? PALETTE[0]!
}

export function formatAxisDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  })
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

export interface DescribableSeries extends ChartableSeries {
  unit: string
}

/** Plain-language summary of a set of series, used as the chart's aria label. */
export function describeSeries(seriesList: readonly DescribableSeries[]): string {
  if (seriesList.length === 0) return 'No data to display.'
  const sentences = seriesList.map(s => {
    const first = s.points[0]
    const last = s.points.at(-1)
    if (!first || !last) return `${s.name} has no data points`
    return (
      `${s.name} moved from ${s.unit}${formatNumber(first.value)} in ${formatAxisDate(first.date)} ` +
      `to ${s.unit}${formatNumber(last.value)} in ${formatAxisDate(last.date)}`
    )
  })
  return `${sentences.join('. ')}.`
}
