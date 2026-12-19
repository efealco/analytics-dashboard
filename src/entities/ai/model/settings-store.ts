import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AiMode } from './types'

interface AiSettingsState {
  mode: AiMode
  /**
   * The visitor's own key. Stored in sessionStorage only: it is cleared when
   * the tab closes and is never written to localStorage or the bundle.
   */
  apiKey: string
  setMode: (mode: AiMode) => void
  setApiKey: (apiKey: string) => void
  removeKey: () => void
}

export const useAiSettings = create<AiSettingsState>()(
  persist(
    (set) => ({
      mode: 'demo',
      apiKey: '',
      setMode: (mode) => set({ mode }),
      setApiKey: (apiKey) => set({ apiKey: apiKey.trim() }),
      removeKey: () => set({ apiKey: '', mode: 'demo' }),
    }),
    {
      name: 'analytics-ai-settings',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
)
