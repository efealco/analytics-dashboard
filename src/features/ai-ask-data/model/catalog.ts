/**
 * The metrics the assistant may chart. Keys are stable identifiers that the
 * structured output must pick from (a zod enum), so a made-up metric is
 * rejected by the schema before it reaches the UI.
 */
export const METRIC_KEYS = [
  'revenue',
  'active_users',
  'sales_current',
  'sales_previous',
  'channel_visitors',
  'channel_revenue',
  'channel_sales',
  'channel_conversion',
] as const

export type MetricKey = (typeof METRIC_KEYS)[number]
export type MetricDimension = 'date' | 'channel'

export interface MetricDefinition {
  key: MetricKey
  label: string
  unit: string
  dimension: MetricDimension
  /** time-series metrics: id of the series in the metrics API response */
  seriesId?: string
  /** channel metrics: field of a ChannelRow */
  field?: 'visitors' | 'revenue' | 'sales' | 'conversion'
}

export const METRIC_CATALOG: Record<MetricKey, MetricDefinition> = {
  revenue: {
    key: 'revenue', label: 'Revenue', unit: '$', dimension: 'date',
    seriesId: '123e4567-e89b-12d3-a456-426614174000',
  },
  active_users: {
    key: 'active_users', label: 'Active users', unit: '', dimension: 'date',
    seriesId: '223e4567-e89b-12d3-a456-426614174001',
  },
  sales_current: {
    key: 'sales_current', label: 'Sales (current period)', unit: '', dimension: 'date',
    seriesId: '223e4567-e89b-12d3-a456-426614174002',
  },
  sales_previous: {
    key: 'sales_previous', label: 'Sales (previous period)', unit: '', dimension: 'date',
    seriesId: '223e4567-e89b-12d3-a456-426614174003',
  },
  channel_visitors: {
    key: 'channel_visitors', label: 'Visitors', unit: '', dimension: 'channel', field: 'visitors',
  },
  channel_revenue: {
    key: 'channel_revenue', label: 'Revenue', unit: '$', dimension: 'channel', field: 'revenue',
  },
  channel_sales: {
    key: 'channel_sales', label: 'Sales', unit: '', dimension: 'channel', field: 'sales',
  },
  channel_conversion: {
    key: 'channel_conversion', label: 'Conversion rate', unit: '%', dimension: 'channel', field: 'conversion',
  },
}

/** Lines describing the catalog for the system prompt. Deterministic, so it caches. */
export function describeCatalog(): string {
  return METRIC_KEYS.map(key => {
    const m = METRIC_CATALOG[key]
    const unit = m.unit ? ` (unit: ${m.unit})` : ''
    const by = m.dimension === 'date' ? 'over time, dimension "date"' : 'per traffic channel, dimension "channel"'
    return `- ${key}: ${m.label}${unit}, ${by}`
  }).join('\n')
}
