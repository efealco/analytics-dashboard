import { useState } from 'react'
import { Providers } from '@/app/providers'
import { Sidebar } from '@/shared/ui/Sidebar'
import { DateRangeFilter, useDashboardStore } from '@/features/date-range-filter'
import { ThemeToggle, useApplyTheme } from '@/features/theme-toggle'
import { AiSettingsControl } from '@/features/ai-settings'
import { AskYourData, PinnedCharts } from '@/features/ai-ask-data'
import { AiInsights } from '@/features/ai-insights'
import { AnomalyPanel } from '@/features/ai-anomalies'
import { WidgetRenderer, SummaryHeader, StatKpiWidget, TrafficBarWidget, ChannelsTableWidget } from '@/widgets'
import type { WidgetDefinition } from '@/entities/dashboard'

const metricWidgets: WidgetDefinition[] = [
  {
    type: 'kpi', config: {
      metricId: '123e4567-e89b-12d3-a456-426614174000',
      label: 'Revenue', unit: '$', showTrend: true
    }
  },
  {
    type: 'kpi', config: {
      metricId: '223e4567-e89b-12d3-a456-426614174001',
      label: 'Active Users', unit: '', showTrend: true
    }
  },
  {
    type: 'area', config: {
      metricIds: [
        '223e4567-e89b-12d3-a456-426614174003',
        '223e4567-e89b-12d3-a456-426614174002',
      ],
      title: 'Sales Over Time (All Stores)',
      showLegend: true, curved: true
    }
  },
  {
    type: 'line', config: {
      metricIds: [
        '123e4567-e89b-12d3-a456-426614174000',
        '223e4567-e89b-12d3-a456-426614174001',
      ],
      title: 'Revenue & Users over time',
      showLegend: true, curved: true
    }
  },
]

function DashboardContent() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const preset = useDashboardStore(s => s.preset)

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">
            Track your key metrics and performance
          </p>
        </div>
        <div className="header-actions">
          <AiSettingsControl open={settingsOpen} onOpenChange={setSettingsOpen} />
          <ThemeToggle />
          <DateRangeFilter />
        </div>
      </header>

      <AskYourData onOpenSettings={() => setSettingsOpen(true)} />

      <section className="ai-section" aria-labelledby="insights-title">
        <div className="section-head">
          <h2 id="insights-title" className="section-title">AI insights</h2>
          <p className="section-subtitle">
            Anomalies are found in code. Claude explains them and writes the narrative.
          </p>
        </div>
        <div className="grid-2 grid-start">
          <AiInsights preset={preset} />
          <AnomalyPanel preset={preset} />
        </div>
      </section>

      <SummaryHeader />

      <div className="grid-3 grid-start">
        {metricWidgets.map((def, i) => (
          <WidgetRenderer key={i} definition={def} />
        ))}
      </div>

      <div className="grid-3 grid-start grid-section">
        <StatKpiWidget config={{ statKey: 'bounceRate', label: 'Bounce rate' }} />
        <StatKpiWidget config={{ statKey: 'conversionRate', label: 'Conversion rate' }} />
        <StatKpiWidget config={{ statKey: 'avgSessionSec', label: 'Avg session' }} />
        <TrafficBarWidget />
      </div>

      <div className="grid-section">
        <ChannelsTableWidget />
      </div>

      <PinnedCharts />
    </div>
  )
}

function Shell() {
  useApplyTheme()
  return (
    <div className="app-shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <Sidebar />
      <main id="main" className="app-main" tabIndex={-1}>
        <DashboardContent />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Providers>
      <Shell />
    </Providers>
  )
}
