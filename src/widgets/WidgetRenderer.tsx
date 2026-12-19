import { KpiWidget } from './kpi-card/KpiWidget'
import { LineChartWidget } from './line-chart/LineChartWidget'
import { AreaChartWidget } from './area-chart/AreaChartWidget'
import { BarChartWidget } from './bar-chart/BarChartWidget'
import { Widget } from '@/shared/ui/Widget'
import type { WidgetDefinition } from '@/entities/dashboard'

interface WidgetRendererProps {
  definition: WidgetDefinition
}

export function WidgetRenderer({ definition }: WidgetRendererProps) {
  switch (definition.type) {
    case 'kpi':
      return <KpiWidget config={definition.config} />
    case 'line':
      return <LineChartWidget config={definition.config} />
    case 'area':
      return <AreaChartWidget config={definition.config} />
    case 'bar':
      return <BarChartWidget config={definition.config} />
    case 'table':
      return (
        <Widget>
          <Widget.Empty message={`"${definition.type}" widget coming soon`} />
        </Widget>
      )
    default: {
      const unreachable: never = definition
      return unreachable
    }
  }
}
