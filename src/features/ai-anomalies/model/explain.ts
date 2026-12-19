import type { AiProvider, AiTextResult } from '@/entities/ai'
import type { Anomaly } from './detect'

export interface AnomalyContext extends Anomaly {
  seriesName: string
  unit: string
}

/**
 * The math is done in code (see ADR-005). The model only explains the
 * anomalies it is given and is told not to introduce new numbers.
 */
export const ANOMALY_SYSTEM_PROMPT = [
  'You explain anomalies that were already detected in a web analytics dashboard.',
  'The detection is deterministic code; you do not decide what is anomalous.',
  'For each anomaly: state what happened in one sentence using only the numbers provided,',
  'then give one plausible explanation to check (campaign change, tracking outage, seasonality, launch).',
  'Never invent figures, dates, or causes you cannot support from the data. Keep the answer under 150 words.',
].join(' ')

export function demoAnomalyExplanation(anomalies: readonly AnomalyContext[]): string {
  if (anomalies.length === 0) return 'No anomalies to explain.'
  return anomalies
    .map(a => {
      const direction = a.direction === 'spike' ? 'above' : 'below'
      const check = a.direction === 'spike'
        ? 'Check whether a campaign, launch or promotion ran in that period.'
        : 'Check for a tracking gap, a paused campaign or a seasonal dip in that period.'
      return `${a.seriesName} on ${a.date} was ${a.unit}${a.value.toLocaleString('en-US')}, ` +
        `${Math.abs(a.zScore).toFixed(1)} standard deviations ${direction} the other periods ` +
        `(baseline ${a.unit}${a.baselineMean.toLocaleString('en-US')}). ${check}`
    })
    .join('\n\n')
}

export function explainAnomalies(
  provider: AiProvider,
  anomalies: readonly AnomalyContext[],
  signal?: AbortSignal,
): Promise<AiTextResult> {
  return provider.generate({
    feature: 'anomaly-explanation',
    system: ANOMALY_SYSTEM_PROMPT,
    userMessage: `Detected anomalies (JSON):\n${JSON.stringify(anomalies)}`,
    maxTokens: 700,
    effort: 'low',
    signal,
    demo: () => demoAnomalyExplanation(anomalies),
  })
}
