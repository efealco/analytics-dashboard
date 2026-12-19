import { useMemo } from 'react'
import { Widget } from '@/shared/ui/Widget'
import { ChartView } from '@/shared/ui/charts/ChartView'
import { useMetrics } from '@/entities/metric'
import { useDashboardStore } from '@/features/date-range-filter/useDashboardStore'
import type { LineChartConfig } from '@/entities/dashboard'
import { seriesToChartData, getSeriesColor, describeSeries } from '@/shared/lib/chart-data'

interface LineChartWidgetProps {
  config: LineChartConfig
}

export function LineChartWidget({ config }: LineChartWidgetProps) {
  const dateRange = useDashboardStore(s => s.dateRange)
  const { data, isPending, isError } = useMetrics(dateRange)

  const seriesList = useMemo(() => {
    if (!data) return []
    return data.data.filter(s => config.metricIds.includes(s.id))
  }, [data, config.metricIds])

  if (isPending) return <Widget><Widget.Loading variant="chart" /></Widget>
  if (isError)   return <Widget><Widget.Error /></Widget>
  if (seriesList.length === 0) return (
    <Widget><Widget.Empty message="No matching metrics found" /></Widget>
  )

  return (
    <Widget>
      <Widget.Header><span>{config.title}</span></Widget.Header>
      <Widget.Body>
        <ChartView
          kind="line"
          title={config.title}
          description={describeSeries(seriesList)}
          data={seriesToChartData(seriesList)}
          xKey="date"
          series={seriesList.map((s, i) => ({ key: s.name, label: s.name, color: getSeriesColor(i) }))}
          curved={config.curved}
          showLegend={config.showLegend}
        />
      </Widget.Body>
    </Widget>
  )
}
