import { Widget } from '@/shared/ui/Widget'
import { ChartView } from '@/shared/ui/charts/ChartView'
import { presetToRange } from '@/shared/lib/date-range'
import { seriesToChartData, getSeriesColor, describeSeries, formatNumber } from '@/shared/lib/chart-data'
import { useMetrics } from '@/entities/metric'
import { useChannels } from '@/entities/analytics'
import { METRIC_CATALOG } from '../model/catalog'
import type { ValidChartSpec } from '../model/chart-spec'

interface GeneratedChartProps {
  spec: ValidChartSpec
}

/**
 * Renders a validated spec with the shared chart component, using the same
 * data hooks as the built-in widgets. The spec's own date range applies.
 */
export function GeneratedChart({ spec }: GeneratedChartProps) {
  const def = METRIC_CATALOG[spec.metric]
  const range = presetToRange(spec.dateRange)
  const metrics = useMetrics(range)
  const channels = useChannels()

  if (def.dimension === 'channel') {
    if (channels.isPending) return <Widget><Widget.Header><span>{spec.title}</span></Widget.Header><Widget.Loading variant="chart" /></Widget>
    if (channels.isError) return <Widget><Widget.Error /></Widget>

    const wanted = spec.filters.channels
    const rows = channels.data.data
      .filter(row => wanted.length === 0 || wanted.includes(row.source))
      .map(row => ({ source: row.source, value: row[def.field!] }))

    return (
      <Widget>
        <Widget.Header><span>{spec.title}</span></Widget.Header>
        <Widget.Body>
          {rows.length === 0 ? (
            <Widget.Empty message="No channels match this filter" />
          ) : (
            <ChartView
              kind="bar"
              title={spec.title}
              description={`${def.label} by channel: ${rows.map(r => `${r.source} ${def.unit}${formatNumber(r.value)}`).join(', ')}.`}
              data={rows}
              xKey="source"
              formatX={s => s}
              series={[{ key: 'value', label: def.label, color: getSeriesColor(0) }]}
              showLegend={false}
            />
          )}
        </Widget.Body>
      </Widget>
    )
  }

  if (metrics.isPending) return <Widget><Widget.Header><span>{spec.title}</span></Widget.Header><Widget.Loading variant={spec.chartType === 'kpi' ? 'kpi' : 'chart'} /></Widget>
  if (metrics.isError) return <Widget><Widget.Error /></Widget>

  const series = metrics.data.data.find(s => s.id === def.seriesId)
  if (!series || series.points.length === 0) {
    return (
      <Widget>
        <Widget.Header><span>{spec.title}</span></Widget.Header>
        <Widget.Empty message="No data for this metric in the selected period" />
      </Widget>
    )
  }

  if (spec.chartType === 'kpi') {
    const latest = series.points.at(-1)!
    const up = series.trend === 'up'
    return (
      <Widget>
        <Widget.Header><span>{spec.title}</span></Widget.Header>
        <Widget.Body>
          <p className="kpi-value">{def.unit}{formatNumber(latest.value)}</p>
          <span className={up ? 'kpi-trend kpi-trend-up' : 'kpi-trend kpi-trend-down'}>
            {series.changePercent >= 0 ? '+' : ''}{series.changePercent.toFixed(1)}% vs last period
          </span>
        </Widget.Body>
      </Widget>
    )
  }

  return (
    <Widget>
      <Widget.Header><span>{spec.title}</span></Widget.Header>
      <Widget.Body>
        <ChartView
          kind={spec.chartType}
          title={spec.title}
          description={describeSeries([{ ...series, unit: def.unit }])}
          data={seriesToChartData([series])}
          xKey="date"
          series={[{ key: series.name, label: def.label, color: getSeriesColor(0) }]}
          showLegend={false}
        />
      </Widget.Body>
    </Widget>
  )
}
