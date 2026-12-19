import { describe, it, expect } from 'vitest'
import { presetToRange } from './date-range'

describe('presetToRange', () => {
  it('returns open bounds for "all"', () => {
    expect(presetToRange('all')).toEqual({ from: null, to: null })
  })

  it('returns an inclusive window for a day preset', () => {
    const now = new Date('2024-03-31T12:00:00Z')
    expect(presetToRange('7d', now)).toEqual({ from: '2024-03-24', to: '2024-03-31' })
    expect(presetToRange('30d', now).from).toBe('2024-03-01')
  })
})
