export interface Point {
  date: string
  value: number
}

export interface Anomaly {
  date: string
  value: number
  zScore: number
  direction: 'spike' | 'drop'
  baselineMean: number
  baselineStdDev: number
}

export interface DetectOptions {
  /** Absolute z-score at or above which a point is flagged. Default 2.5. */
  threshold?: number
  /** Minimum number of other points needed to form a baseline. Default 4. */
  minBaseline?: number
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

/** Sample standard deviation (n - 1). */
function sampleStdDev(values: readonly number[], m: number): number {
  const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1)
  return Math.sqrt(variance)
}

/**
 * Leave-one-out z-score. Each point is compared with the baseline formed by
 * the other points, so one extreme value cannot inflate its own standard
 * deviation (which happens with short series and a plain z-score).
 */
export function detectAnomalies(points: readonly Point[], options: DetectOptions = {}): Anomaly[] {
  const { threshold = 2.5, minBaseline = 4 } = options
  const anomalies: Anomaly[] = []

  points.forEach((point, i) => {
    const others = points.filter((_, j) => j !== i).map(p => p.value)
    if (others.length < minBaseline) return

    const baselineMean = mean(others)
    const baselineStdDev = sampleStdDev(others, baselineMean)
    if (baselineStdDev === 0) return

    const zScore = (point.value - baselineMean) / baselineStdDev
    if (Math.abs(zScore) < threshold) return

    anomalies.push({
      date: point.date,
      value: point.value,
      zScore: Math.round(zScore * 100) / 100,
      direction: zScore > 0 ? 'spike' : 'drop',
      baselineMean: Math.round(baselineMean * 100) / 100,
      baselineStdDev: Math.round(baselineStdDev * 100) / 100,
    })
  })

  return anomalies
}
