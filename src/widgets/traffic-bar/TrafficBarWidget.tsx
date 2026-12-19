import { Widget } from '@/shared/ui/Widget'
import { ChartView } from '@/shared/ui/charts/ChartView'
import { useTraffic } from '@/entities/analytics'
import { useDashboardStore } from '@/features/date-range-filter/useDashboardStore'

const DIRECT_COLOR   = 'var(--chart-1)'
const INDIRECT_COLOR = 'var(--chart-2)'

export function TrafficBarWidget() {
  const dateRange = useDashboardStore(s => s.dateRange)
  const { data, isPending, isError } = useTraffic(dateRange)

  if (isPending) return <Widget><Widget.Loading variant="chart" /></Widget>
  if (isError)   return <Widget><Widget.Error /></Widget>
  if (data.data.length === 0) return (
    <Widget><Widget.Empty message="No traffic data for this period" /></Widget>
  )

  const first = data.data[0]!
  const last = data.data.at(-1)!
  const title = 'Direct vs Indirect traffic'

  return (
    <Widget>
      <Widget.Header><span>{title}</span></Widget.Header>
      <Widget.Body>
        <ChartView
          kind="bar"
          title={title}
          description={`Direct and indirect visits per month from ${first.date} to ${last.date}; latest month has ${last.direct} direct and ${last.indirect} indirect visits.`}
          data={data.data.map(p => ({ date: p.date, Direct: p.direct, Indirect: p.indirect }))}
          xKey="date"
          series={[
            { key: 'Direct', label: 'Direct', color: DIRECT_COLOR },
            { key: 'Indirect', label: 'Indirect', color: INDIRECT_COLOR },
          ]}
        />
      </Widget.Body>
    </Widget>
  )
}
