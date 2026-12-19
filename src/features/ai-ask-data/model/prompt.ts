import { describeCatalog } from './catalog'
import { CHART_TYPES, DATE_RANGES } from './chart-spec'

/**
 * System prompt for "Ask your data". It is built only from constants and the
 * channel list, so every question shares the same cacheable prefix.
 */
export function buildAskSystemPrompt(channelNames: readonly string[]): string {
  return [
    'You turn a question about a web analytics dashboard into a chart specification.',
    'Reply only with the structured object. Do not add commentary outside it.',
    '',
    'Available metrics:',
    describeCatalog(),
    '',
    `Known traffic channels: ${channelNames.join(', ')}.`,
    '',
    'Rules:',
    `- chartType is one of: ${CHART_TYPES.join(', ')}.`,
    '- Use dimension "date" with line, area, or kpi. kpi shows the latest value.',
    '- Use dimension "channel" with bar only. Put channel names in filters.channels to narrow it, or leave it empty for all channels.',
    `- dateRange is one of: ${DATE_RANGES.join(', ')}. Use "all" when the question names no period.`,
    '- Pick the closest available metric. If the question cannot be answered exactly, say so briefly in rationale.',
    '- rationale: one or two plain sentences explaining why this chart answers the question.',
    '- title: a short chart title, at most 60 characters.',
  ].join('\n')
}
