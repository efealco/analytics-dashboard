import { useMemo } from 'react'
import { createDemoProvider } from './demo-provider'
import { createLiveProvider } from './live-provider'
import { useAiSettings } from '../model/settings-store'
import type { AiProvider } from '../model/types'

/** The provider for the current mode. Switching mode or key swaps it. */
export function useAiProvider(): AiProvider {
  const mode = useAiSettings(s => s.mode)
  const apiKey = useAiSettings(s => s.apiKey)
  return useMemo(
    () => (mode === 'live' ? createLiveProvider(apiKey) : createDemoProvider()),
    [mode, apiKey],
  )
}
