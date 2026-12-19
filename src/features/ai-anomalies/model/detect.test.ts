import { describe, it, expect } from 'vitest'
import { detectAnomalies } from './detect'

const series = (values: number[]) =>
  values.map((value, i) => ({ date: `2024-0${i + 1}-01`, value }))

describe('detectAnomalies', () => {
  it('flags a clear spike and reports its direction', () => {
    const [anomaly] = detectAnomalies(series([100, 102, 98, 101, 99, 100, 300]))
    expect(anomaly).toMatchObject({ date: '2024-07-01', value: 300, direction: 'spike' })
    expect(anomaly!.zScore).toBeGreaterThan(2.5)
  })

  it('flags a drop as negative', () => {
    const found = detectAnomalies(series([100, 102, 98, 101, 99, 100, 10]))
    expect(found[0]?.direction).toBe('drop')
  })

  it('does not flag ordinary variation', () => {
    expect(detectAnomalies(series([100, 105, 95, 102, 98, 101]))).toEqual([])
  })

  it('needs enough points to form a baseline', () => {
    expect(detectAnomalies(series([1, 2, 500]))).toEqual([])
  })

  it('does not divide by zero on a flat series', () => {
    expect(detectAnomalies(series([5, 5, 5, 5, 5, 9]))).toEqual([])
  })

  it('leave-one-out keeps the outlier from inflating its own baseline', () => {
    // A plain z-score on this series would hide the 900 behind its own spread.
    const found = detectAnomalies(series([100, 101, 99, 100, 102, 900]))
    expect(found.map(a => a.value)).toEqual([900])
  })
})
