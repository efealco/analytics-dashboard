import { useRef, useState } from 'react'
import { AI_ERROR_MESSAGES, AiError, UsageFooter, toAiError, useAiProvider } from '@/entities/ai'
import type { AiUsage } from '@/entities/ai'
import { useChannels, useSummaryStats } from '@/entities/analytics'
import { useMetrics } from '@/entities/metric'
import { presetToRange } from '@/shared/lib/date-range'
import type { DateRangePreset } from '@/shared/lib/date-range'
import { Widget } from '@/shared/ui/Widget'
import { buildInsightsSnapshot } from '../model/snapshot'
import { INSIGHTS_SYSTEM_PROMPT } from '../model/prompt'
import { demoInsightsNarrative } from '../model/demo'

interface AiInsightsProps {
  preset: DateRangePreset
}

type Status = 'idle' | 'streaming' | 'done' | 'error'

/** Streams a narrative about the current dashboard data. */
export function AiInsights({ preset }: AiInsightsProps) {
  const provider = useAiProvider()
  const metrics = useMetrics(presetToRange(preset))
  const summary = useSummaryStats()
  const channels = useChannels()

  const [status, setStatus] = useState<Status>('idle')
  const [text, setText] = useState('')
  const [usage, setUsage] = useState<AiUsage | null>(null)
  const [error, setError] = useState<AiError | null>(null)
  const [truncated, setTruncated] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)

  const ready = metrics.data !== undefined && channels.data !== undefined
  const streaming = status === 'streaming'

  async function generate() {
    if (!metrics.data || !channels.data) return
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    const snapshot = buildInsightsSnapshot({
      period: preset,
      metrics: metrics.data.data,
      summary: summary.data ?? null,
      channels: channels.data.data,
    })

    setStatus('streaming')
    setText('')
    setError(null)
    setTruncated(false)
    try {
      const result = await provider.stream(
        {
          feature: 'insights',
          system: INSIGHTS_SYSTEM_PROMPT,
          userMessage: `Dashboard data for period "${preset}" (JSON):\n${JSON.stringify(snapshot)}`,
          maxTokens: 1200,
          effort: 'medium',
          signal: controller.signal,
          demo: () => demoInsightsNarrative(snapshot),
        },
        delta => setText(previous => previous + delta),
      )
      setUsage(result.usage)
      setTruncated(result.stopReason === 'max_tokens')
      setStatus('done')
    } catch (e) {
      if (controller.signal.aborted) {
        setStatus('done') // keep whatever streamed before Stop
        return
      }
      setError(toAiError(e))
      setStatus('error')
    }
  }

  function stop() {
    controllerRef.current?.abort()
  }

  return (
    <Widget>
      <Widget.Header>
        <span>AI insights</span>
        <span className="badge-ai">{streaming ? 'Streaming' : 'Claude'}</span>
      </Widget.Header>
      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="header-actions">
          {streaming ? (
            <button type="button" className="btn btn-small" onClick={stop}>Stop</button>
          ) : (
            <button type="button" className="btn btn-primary btn-small" onClick={() => void generate()} disabled={!ready}>
              {text ? 'Regenerate' : 'Generate insights'}
            </button>
          )}
          {!ready && !metrics.isError && <span className="ai-note">Loading data…</span>}
          {(metrics.isError || channels.isError) && <span className="ai-note">Data failed to load.</span>}
        </div>

        {error && (
          <p role="alert" className="ai-error">
            {error.kind === 'aborted' ? AI_ERROR_MESSAGES.aborted : error.message}
          </p>
        )}

        {!text && status === 'idle' && (
          <p className="ai-note">
            Streams a short narrative about trends, anomalies and next steps, based on the metrics on this page.
          </p>
        )}

        <div className="ai-text" role="region" aria-label="Generated insights" aria-busy={streaming} aria-live="polite">
          {text}
        </div>

        {truncated && <p className="ai-note">The answer hit its length limit and was cut short.</p>}
        <UsageFooter usage={usage} label="insights" />
      </div>
    </Widget>
  )
}
