import type { InsightsSnapshot } from './snapshot'

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

/**
 * Deterministic demo narrative built from the same snapshot the live model
 * receives, so the demo reads like a real answer for the data on screen.
 */
export function demoInsightsNarrative(snapshot: InsightsSnapshot): string {
  const lines: string[] = ['Trends']

  for (const m of snapshot.metrics) {
    const direction = m.changePercent >= 0 ? 'up' : 'down'
    lines.push(
      `- ${m.name} is ${direction} ${Math.abs(m.changePercent).toFixed(1)}% this period, ` +
      `from ${m.unit}${fmt(m.first.value)} to ${m.unit}${fmt(m.latest.value)}.`,
    )
  }

  const byConversion = [...snapshot.channels].sort((a, b) => b.conversion - a.conversion)
  const best = byConversion[0]
  const worst = byConversion.at(-1)
  if (snapshot.summary) {
    const bounce = snapshot.summary.vsLastPeriod.bounceRate
    lines.push(`- Bounce rate is ${snapshot.summary.bounceRate.toFixed(1)}% (${bounce >= 0 ? '+' : ''}${bounce.toFixed(1)}% vs last period).`)
  }

  const swings = snapshot.metrics
    .map(m => ({ name: m.name, spread: m.max - m.min, min: m.min, max: m.max, unit: m.unit }))
    .sort((a, b) => b.spread - a.spread)
  lines.push('', 'Anomalies')
  const wide = swings[0]
  if (wide && wide.spread > 0) {
    lines.push(`- ${wide.name} ranges from ${wide.unit}${fmt(wide.min)} to ${wide.unit}${fmt(wide.max)}; check the low point against campaign dates.`)
  } else {
    lines.push('- None stand out in this period.')
  }

  lines.push('', 'Suggested actions')
  if (best) lines.push(`- Put more budget behind ${best.source}, the highest-converting channel at ${best.conversion.toFixed(1)}%.`)
  if (worst && worst !== best) lines.push(`- Review ${worst.source}, which converts at ${worst.conversion.toFixed(1)}%.`)
  lines.push('- Keep the date range comparable when you judge a trend.')

  return lines.join('\n')
}
