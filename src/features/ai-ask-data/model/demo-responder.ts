import { METRIC_CATALOG } from './catalog'
import type { MetricKey } from './catalog'
import type { ChartSpec, ChartType } from './chart-spec'

/** First distinctive word of a channel name, e.g. "Google (organic)" -> "google". */
function channelKeyword(name: string): string {
  return name.toLowerCase().split(/[\s./()/]+/).find(part => part.length >= 3) ?? name.toLowerCase()
}

/**
 * Deterministic stand-in for the model, used in demo mode and in the offline
 * eval. Keyword rules only; the output still goes through the same schema
 * and catalog validation as a live answer.
 */
export function demoChartSpec(question: string, channelNames: readonly string[]): ChartSpec {
  const q = question.toLowerCase()

  const mentioned = channelNames.filter(name => q.includes(channelKeyword(name)))
  const byChannel =
    mentioned.length > 0 ||
    /\b(channel|channels|source|sources|site|sites|platform|platforms|converts?|conversion|which|compare|best|worst|top)\b/.test(q)

  let metric: MetricKey
  let dimension: 'date' | 'channel'
  let chartType: ChartType

  if (byChannel) {
    dimension = 'channel'
    chartType = 'bar'
    if (/conver/.test(q)) metric = 'channel_conversion'
    else if (/sale/.test(q)) metric = 'channel_sales'
    else if (/visit|traffic|session/.test(q)) metric = 'channel_visitors'
    else metric = 'channel_revenue'
  } else {
    dimension = 'date'
    if (/user/.test(q)) metric = 'active_users'
    else if (/previous/.test(q)) metric = 'sales_previous'
    else if (/sale/.test(q)) metric = 'sales_current'
    else metric = 'revenue'

    if (/\b(latest|right now|today|current total)\b/.test(q) && !/trend|over time/.test(q)) chartType = 'kpi'
    else if (/\b(area|cumulative|stacked)\b/.test(q)) chartType = 'area'
    else chartType = 'line'
  }

  let dateRange: ChartSpec['dateRange'] = 'all'
  if (/\b(7 days?|seven days|last week|this week|7d)\b/.test(q)) dateRange = '7d'
  else if (/\b(30 days?|thirty days|last month|this month|30d)\b/.test(q)) dateRange = '30d'
  else if (/\b(90 days?|ninety days|quarter|3 months|90d)\b/.test(q)) dateRange = '90d'

  const def = METRIC_CATALOG[metric]
  const title =
    dimension === 'channel'
      ? `${def.label} by channel`
      : chartType === 'kpi'
        ? `Latest ${def.label.toLowerCase()}`
        : `${def.label} over time`

  const scope = dimension === 'channel'
    ? (mentioned.length > 0 ? `for ${mentioned.join(' and ')}` : 'across all channels')
    : 'over time'

  return {
    chartType,
    metric,
    dimension,
    filters: { channels: dimension === 'channel' ? mentioned : [] },
    dateRange,
    title,
    rationale: `Matched the question to ${def.label.toLowerCase()} ${scope}. A ${chartType} chart fits this comparison.`,
  }
}
