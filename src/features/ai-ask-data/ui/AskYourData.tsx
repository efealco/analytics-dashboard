import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AiError, UsageFooter, toAiError, useAiProvider, useAiSettings } from '@/entities/ai'
import type { AiUsage } from '@/entities/ai'
import { useChannels } from '@/entities/analytics'
import { askYourData } from '../model/ask'
import { EXAMPLE_QUESTIONS } from '../model/examples'
import { specKey, usePinnedCharts } from '../model/pinned-store'
import type { ValidChartSpec } from '../model/chart-spec'
import { GeneratedChart } from './GeneratedChart'

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; question: string; spec: ValidChartSpec; usage: AiUsage }
  | { status: 'error'; error: AiError }

interface AskYourDataProps {
  onOpenSettings: () => void
}

export function AskYourData({ onOpenSettings }: AskYourDataProps) {
  const provider = useAiProvider()
  const mode = useAiSettings(s => s.mode)
  const channels = useChannels()
  const charts = usePinnedCharts(s => s.charts)
  const pin = usePinnedCharts(s => s.pin)

  const [question, setQuestion] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const channelNames = channels.data?.data.map(row => row.source) ?? []
  const loading = state.status === 'loading'

  async function ask(text: string) {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setQuestion(text)
    setState({ status: 'loading' })
    try {
      const result = await askYourData({ question: text, channelNames, provider, signal: controller.signal })
      if (!controller.signal.aborted) setState({ status: 'done', question: text, spec: result.spec, usage: result.usage })
    } catch (error) {
      if (controller.signal.aborted) return
      setState({ status: 'error', error: toAiError(error) })
    }
  }

  function cancel() {
    controllerRef.current?.abort()
    setState({ status: 'idle' })
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (question.trim() && !loading) void ask(question)
  }

  const pinned = state.status === 'done' && charts.some(c => specKey(c.spec) === specKey(state.spec))

  return (
    <section className="ai-section" aria-labelledby="ask-title">
      <div className="section-head">
        <h2 id="ask-title" className="section-title">
          Ask your data <span className="badge-ai">AI</span>
        </h2>
        <p className="section-subtitle">
          Describe a chart in plain language. The model proposes a structured chart spec, the app checks it against
          the real metrics, and then renders it with the same chart components as the rest of the dashboard.
        </p>
      </div>

      <div className="widget" style={{ padding: 16 }}>
        <form className="ai-form" onSubmit={onSubmit}>
          <label htmlFor="ask-input" className="field-label">Your question</label>
          <div className="ai-form-row">
            <input
              id="ask-input"
              className="input"
              type="text"
              value={question}
              maxLength={300}
              placeholder="e.g. Which channel converts best?"
              onChange={e => setQuestion(e.target.value)}
              aria-describedby="ask-mode-note"
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !question.trim()}>
              {loading ? 'Thinking…' : 'Ask'}
            </button>
            {loading && (
              <button type="button" className="btn" onClick={cancel}>Cancel</button>
            )}
          </div>
          <p id="ask-mode-note" className="ai-note">
            {mode === 'demo'
              ? 'Demo mode: answers come from built-in fixtures, so no key is needed.'
              : 'Live mode: your key is used from this browser only and sent to api.anthropic.com.'}
          </p>
          <div className="ai-chips" role="group" aria-label="Example questions">
            {EXAMPLE_QUESTIONS.map(example => (
              <button key={example} type="button" className="chip" onClick={() => void ask(example)} disabled={loading}>
                {example}
              </button>
            ))}
          </div>
        </form>

        <div className="ai-result" aria-live="polite" style={{ marginTop: 16 }}>
          {state.status === 'loading' && <p className="ai-note">Generating a chart spec…</p>}

          {state.status === 'error' && (
            <div className="ai-error" role="alert">
              <span>{state.error.message}</span>
              {state.error.kind === 'missing-key' && (
                <button type="button" className="btn btn-small" onClick={onOpenSettings}>Open AI settings</button>
              )}
              {state.error.details.length > 0 && (
                <span className="ai-note" style={{ width: '100%' }}>{state.error.details.join('; ')}</span>
              )}
            </div>
          )}

          {state.status === 'done' && (
            <>
              <p className="ai-rationale"><strong>Why this chart:</strong> {state.spec.rationale}</p>
              <GeneratedChart spec={state.spec} />
              <div className="header-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  disabled={pinned}
                  onClick={() => pin(state.spec)}
                >
                  {pinned ? 'Pinned to dashboard' : 'Pin to dashboard'}
                </button>
                <span className="ai-note">Question: “{state.question}”</span>
              </div>
              <details>
                <summary className="ai-note">Chart spec (JSON)</summary>
                <pre className="ai-note" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>
                  {JSON.stringify(state.spec, null, 2)}
                </pre>
              </details>
              <UsageFooter usage={state.usage} label="ask-your-data" />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
