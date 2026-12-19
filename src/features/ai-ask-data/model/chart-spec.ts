import { z } from 'zod'
import { METRIC_CATALOG, METRIC_KEYS } from './catalog'
import type { MetricKey } from './catalog'

export const CHART_TYPES = ['line', 'area', 'bar', 'kpi'] as const
export const DATE_RANGES = ['7d', '30d', '90d', 'all'] as const
export type ChartType = (typeof CHART_TYPES)[number]

/** Structured-output schema: the model must answer in exactly this shape. */
export const chartSpecSchema = z.object({
  chartType: z.enum(CHART_TYPES),
  metric: z.enum(METRIC_KEYS),
  dimension: z.enum(['date', 'channel']),
  filters: z.object({
    /** Channel names to include when dimension is "channel". Empty means all. */
    channels: z.array(z.string()),
  }),
  dateRange: z.enum(DATE_RANGES),
  title: z.string(),
  rationale: z.string(),
})

export type ChartSpec = z.infer<typeof chartSpecSchema>

/** A spec that passed validation against the real catalog and channel list. */
export type ValidChartSpec = ChartSpec & { metric: MetricKey; filters: { channels: string[] } }

export type SpecValidation =
  | { ok: true; spec: ValidChartSpec }
  | { ok: false; issues: string[] }

const ALLOWED_TYPES: Record<'date' | 'channel', readonly ChartType[]> = {
  date: ['line', 'area', 'kpi'],
  channel: ['bar'],
}

/**
 * Checks a parsed spec against the metrics that actually exist. The zod enum
 * already limits metric keys; this covers the rules that depend on the data:
 * dimension/metric pairing, chart type support, and known channel names.
 */
export function validateChartSpec(spec: ChartSpec, channelNames: readonly string[]): SpecValidation {
  const issues: string[] = []
  const def = METRIC_CATALOG[spec.metric]

  if (def.dimension !== spec.dimension) {
    issues.push(`metric "${spec.metric}" is not available by ${spec.dimension}`)
  }
  if (!ALLOWED_TYPES[spec.dimension].includes(spec.chartType)) {
    issues.push(`chart type "${spec.chartType}" cannot show ${spec.dimension} data`)
  }

  const channels: string[] = []
  for (const requested of spec.filters.channels) {
    const match = channelNames.find(name => name.toLowerCase() === requested.trim().toLowerCase())
    if (match) channels.push(match)
    else issues.push(`unknown channel "${requested}"`)
  }
  if (channels.length > 0 && spec.dimension !== 'channel') {
    issues.push('channel filters only apply to channel charts')
  }

  if (issues.length > 0) return { ok: false, issues }

  const title = spec.title.trim() || def.label
  const rationale = spec.rationale.trim()
  return {
    ok: true,
    spec: { ...spec, title, rationale, filters: { channels } },
  }
}
