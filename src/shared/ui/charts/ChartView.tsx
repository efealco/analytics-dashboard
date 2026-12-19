import { useId } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatAxisDate, formatNumber } from '@/shared/lib/chart-data'
import type { ChartRow } from '@/shared/lib/chart-data'

export interface ChartSeries {
  /** Key of the value in each row. */
  key: string
  label: string
  color: string
}

export interface ChartViewProps {
  kind: 'line' | 'area' | 'bar'
  data: ChartRow[]
  /** Key of the category/time value in each row. */
  xKey: string
  series: ChartSeries[]
  title: string
  /** Plain-language summary announced by screen readers. */
  description: string
  curved?: boolean
  showLegend?: boolean
  /** Bars only: stack series on top of each other. */
  stacked?: boolean
  height?: number
  /** Formats the x value, e.g. dates. Defaults to month + year for ISO dates. */
  formatX?: (raw: string) => string
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/

function defaultFormatX(raw: string): string {
  return isoDate.test(raw) ? formatAxisDate(raw) : raw
}

/**
 * Accessible chart wrapper: the chart is exposed as a labelled image and a
 * native table with the same numbers is available underneath.
 */
export function ChartView({
  kind, data, xKey, series, title, description,
  curved = true, showLegend = true, stacked = false, height = 260, formatX = defaultFormatX,
}: ChartViewProps) {
  const titleId = useId()
  const type = curved ? 'monotone' : 'linear'

  const axes = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" {...(kind === 'bar' ? { vertical: false } : {})} />
      <XAxis
        dataKey={xKey}
        tickFormatter={v => (typeof v === 'string' ? formatX(v) : String(v))}
        tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
        stroke="var(--chart-grid)"
      />
      <YAxis
        tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
        stroke="var(--chart-grid)"
        tickFormatter={v => (typeof v === 'number' ? formatNumber(v) : String(v))}
      />
      <Tooltip
        labelFormatter={v => (typeof v === 'string' ? formatX(v) : String(v))}
        formatter={v => (typeof v === 'number' ? formatNumber(v) : String(v))}
        contentStyle={{ fontSize: 12, background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
      />
      {showLegend && series.length > 1 && <Legend />}
    </>
  )

  return (
    <figure className="chart" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">{title}</figcaption>
      <div role="img" aria-label={description}>
        <ResponsiveContainer width="100%" height={height}>
          {kind === 'bar' ? (
            <BarChart data={data}>
              {axes}
              {series.map(s => (
                <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={stacked ? 0 : [4, 4, 0, 0]} {...(stacked ? { stackId: 'total' } : {})} />
              ))}
            </BarChart>
          ) : kind === 'area' ? (
            <AreaChart data={data}>
              {axes}
              {series.map(s => (
                <Area key={s.key} dataKey={s.key} name={s.label} stroke={s.color} fill={s.color}
                  fillOpacity={0.12} strokeWidth={2} dot={false} type={type} />
              ))}
            </AreaChart>
          ) : (
            <LineChart data={data}>
              {axes}
              {series.map(s => (
                <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color}
                  strokeWidth={2} dot={false} type={type} />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="chart-data">
        <summary>View data table</summary>
        <div className="chart-data-scroll">
          <table className="data-table">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: 'left' }}>{xKey === 'date' ? 'Date' : 'Category'}</th>
                {series.map(s => (
                  <th key={s.key} scope="col" style={{ textAlign: 'right' }}>{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={i}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 500 }}>
                    {typeof row[xKey] === 'string' ? formatX(row[xKey] as string) : String(row[xKey])}
                  </th>
                  {series.map(s => (
                    <td key={s.key} style={{ textAlign: 'right' }}>
                      {typeof row[s.key] === 'number' ? formatNumber(row[s.key] as number) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
