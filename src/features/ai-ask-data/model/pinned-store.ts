import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ValidChartSpec } from './chart-spec'

export interface PinnedChart {
  id: string
  spec: ValidChartSpec
  pinnedAt: string
}

interface PinnedState {
  charts: PinnedChart[]
  pin: (spec: ValidChartSpec) => void
  unpin: (id: string) => void
  isPinned: (spec: ValidChartSpec) => boolean
}

/** Stable identity for a spec, so the same chart cannot be pinned twice. */
export function specKey(spec: ValidChartSpec): string {
  return JSON.stringify([spec.chartType, spec.metric, spec.dimension, spec.filters.channels, spec.dateRange])
}

export const usePinnedCharts = create<PinnedState>()(
  persist(
    (set, get) => ({
      charts: [],
      pin: (spec) => {
        if (get().isPinned(spec)) return
        const chart: PinnedChart = {
          id: crypto.randomUUID(),
          spec,
          pinnedAt: new Date().toISOString(),
        }
        set(state => ({ charts: [...state.charts, chart] }))
      },
      unpin: (id) => set(state => ({ charts: state.charts.filter(c => c.id !== id) })),
      isPinned: (spec) => get().charts.some(c => specKey(c.spec) === specKey(spec)),
    }),
    {
      name: 'analytics-pinned-charts',
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ charts: state.charts }),
    },
  ),
)
