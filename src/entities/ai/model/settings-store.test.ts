import { describe, it, expect, beforeEach } from 'vitest'
import { useAiSettings } from './settings-store'

describe('useAiSettings', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useAiSettings.setState({ mode: 'demo', apiKey: '' })
  })

  it('defaults to demo mode with no key', () => {
    expect(useAiSettings.getState()).toMatchObject({ mode: 'demo', apiKey: '' })
  })

  it('trims keys and stores them only in sessionStorage', () => {
    useAiSettings.getState().setApiKey('  sk-ant-abc  ')
    expect(useAiSettings.getState().apiKey).toBe('sk-ant-abc')
    expect(sessionStorage.getItem('analytics-ai-settings')).toContain('sk-ant-abc')
    expect(localStorage.getItem('analytics-ai-settings')).toBeNull()
  })

  it('removing the key also returns to demo mode', () => {
    useAiSettings.setState({ mode: 'live', apiKey: 'sk-x' })
    useAiSettings.getState().removeKey()
    expect(useAiSettings.getState()).toMatchObject({ mode: 'demo', apiKey: '' })
  })
})
