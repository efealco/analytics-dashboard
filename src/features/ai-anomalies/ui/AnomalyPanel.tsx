import { useMemo, useState } from 'react'
import { AiError, UsageFooter, toAiError, useAiProvider } from '@/entities/ai'
import type { AiUsage } from '@/entities/ai'
import { useMetrics } from '@/entities/metric'
import { presetToRange } from '@/shared/lib/date-range'
import type { DateRangePreset } from '@/shared/lib/date-range'
import { formatNumber, formatAxisDate } from '@/shared/lib/chart-data'
import { Widget } from '@/shared/ui/Widget'
import { detectAnomalies } from '../model/detect'
import type { AnomalyContext } from '../model/explain'
import { explainAnomalies } from '../model/explain'

interface AnomalyPanelProps {
  preset: DateRangePreset
}

export function AnomalyPanel({ preset }: AnomalyPanelProps) {
  const provider = useAiProvider()
  const { data, isPending, isError } = useMetrics(presetToRange(preset))
  const [explanation, setExplanation] = useState<string | null>(null)
  const [usage, setUsage] = useState<AiUsage | null>(null)
  const [error, setError] = useState<AiError | null>(null)
  const [busy, setBusy] = useState(false)

  const anomalies = useMemo<AnomalyContext[]>(() => {
    if (!data) return []
    return data.data.flatMap(series =>
      detectAnomalies(series.points).map(a => ({ ...a, seriesName: series.name, unit: series.unit })),
    )
  }, [data])

  async function explain() {
    setBusy(true)
    setError(null)
    try {
      const result = await explainAnomalies(provider, anomalies)
      setExplanation(result.text)
      setUsage(result.usage)
    } catch (e) {
      setError(toAiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Widget>
      <Widget.Header>
        <span>Anomalies</span>
        <span className="badge-ai">z-score</span>
      </Widget.Header>
      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p className="ai-note">
          Detected in code with a leave-one-out z-score (|z| ≥ 2.5). Claude only explains the results.
        </p>

        {isPending && <Widget.Loading variant="chart" />}
        {isError && <Widget.Error />}

        {!isPending && !isError && anomalies.length === 0 && (
          <p className="ai-note">No anomalies in this period.</p>
        )}

        {anomalies.length > 0 && (
          <>
            <ul className="ai-anomaly-list" aria-label="Detected anomalies">
              {anomalies.map(a => (
                <li key={`${a.seriesName}-${a.date}`} className="ai-anomaly">
                  <span>
                    <strong>{a.seriesName}</strong> · {formatAxisDate(a.date)} · {a.unit}{formatNumber(a.value)}
                  </span>
                  <span className={a.direction === 'spike' ? 'badge badge-up' : 'badge badge-down'}>
                    {a.direction} {a.zScore > 0 ? '+' : ''}{a.zScore.toFixed(1)}σ
                  </span>
                </li>
              ))}
            </ul>
            <div className="header-actions">
              <button type="button" className="btn btn-small" onClick={() => void explain()} disabled={busy}>
                {busy ? 'Explaining…' : 'Explain with AI'}
              </button>
            </div>
          </>
        )}

        {error && <p role="alert" className="ai-error">{error.message}</p>}
        {explanation && (
          <div aria-live="polite">
            <p className="ai-text">{explanation}</p>
            <UsageFooter usage={usage} label="anomaly-explanation" />
          </div>
        )}
      </div>
    </Widget>
  )
}
