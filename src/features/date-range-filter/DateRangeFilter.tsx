import { useDashboardStore } from './useDashboardStore'
import type { DateRangePreset } from './useDashboardStore'

const PRESETS: { label: string; value: DateRangePreset }[] = [
  { label: 'Last 7 days',  value: '7d'  },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 90 days', value: '90d' },
  { label: 'All time',     value: 'all' },
]

export function DateRangeFilter() {
  const preset    = useDashboardStore(s => s.preset)
  const setPreset = useDashboardStore(s => s.setPreset)

  return (
    <div className="segmented" role="group" aria-label="Date range">
      {PRESETS.map(({ label, value }) => (
        <button
          key={value}
          type="button"
          aria-pressed={preset === value}
          onClick={() => setPreset(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
