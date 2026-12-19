import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ChartView } from '@/shared/ui/charts/ChartView'

describe('ChartView', () => {
  it('exposes the chart as a labelled image with a summary', () => {
    render(
      <ChartView
        kind="bar"
        title="Conversion by channel"
        description="Conversion by channel: Github.com 4.7%, Facebook 4.4%."
        data={[{ source: 'Github.com', value: 4.7 }, { source: 'Facebook', value: 4.4 }]}
        xKey="source"
        formatX={s => s}
        series={[{ key: 'value', label: 'Conversion', color: 'var(--chart-1)' }]}
      />,
    )
    expect(screen.getByRole('img', { name: /Github\.com 4\.7%/ })).toBeInTheDocument()
    expect(screen.getByRole('figure', { name: 'Conversion by channel' })).toBeInTheDocument()
  })

  it('provides a data table fallback with the same values', () => {
    render(
      <ChartView
        kind="line"
        title="Revenue"
        description="Revenue went up."
        data={[{ date: '2024-01-01', Revenue: 1200 }, { date: '2024-02-01', Revenue: 1850 }]}
        xKey="date"
        series={[{ key: 'Revenue', label: 'Revenue', color: 'var(--chart-1)' }]}
      />,
    )
    const table = screen.getByRole('table', { name: 'Revenue' })
    expect(table).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '1,850' })).toBeInTheDocument()
  })
})
