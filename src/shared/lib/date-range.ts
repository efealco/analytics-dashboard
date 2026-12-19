export type DateRangePreset = '7d' | '30d' | '90d' | 'all'

export interface DateRange {
  from: string | null
  to: string | null
}

export const DATE_RANGE_PRESETS: readonly DateRangePreset[] = ['7d', '30d', '90d', 'all']

/** Converts a preset to inclusive ISO (YYYY-MM-DD) bounds. */
export function presetToRange(preset: DateRangePreset, now: Date = new Date()): DateRange {
  if (preset === 'all') return { from: null, to: null }

  const days = { '7d': 7, '30d': 30, '90d': 90 }[preset]
  const from = new Date(now)
  from.setDate(from.getDate() - days)

  return {
    from: from.toISOString().split('T')[0]!,
    to: now.toISOString().split('T')[0]!,
  }
}
