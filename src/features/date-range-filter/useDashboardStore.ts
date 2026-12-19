import { create } from 'zustand'
import { presetToRange } from '@/shared/lib/date-range'
import type { DateRange, DateRangePreset } from '@/shared/lib/date-range'

export type { DateRangePreset, DateRange } from '@/shared/lib/date-range'

interface DashboardState {
  preset: DateRangePreset
  dateRange: DateRange
  setPreset: (preset: DateRangePreset) => void
}

export const useDashboardStore = create<DashboardState>()((set) => ({
  preset: 'all',
  dateRange: { from: null, to: null },

  setPreset: (preset) =>
    set({
      preset,
      dateRange: presetToRange(preset),
    }),
}))
