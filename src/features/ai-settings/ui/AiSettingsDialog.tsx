import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useAiSettings } from '@/entities/ai'
import type { AiMode } from '@/entities/ai'

interface AiSettingsDialogProps {
  onClose: () => void
}

export function AiSettingsDialog({ onClose }: AiSettingsDialogProps) {
  const titleId = useId()
  const keyId = useId()
  const storedMode = useAiSettings(s => s.mode)
  const storedKey = useAiSettings(s => s.apiKey)
  const setMode = useAiSettings(s => s.setMode)
  const setApiKey = useAiSettings(s => s.setApiKey)
  const removeKey = useAiSettings(s => s.removeKey)

  const [mode, setDraftMode] = useState<AiMode>(storedMode)
  const [key, setKey] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = key.trim()
    if (mode === 'live' && !trimmed && !storedKey) {
      setError('Paste an Anthropic API key to use live mode, or choose demo mode.')
      return
    }
    if (trimmed) setApiKey(trimmed)
    setMode(mode)
    onClose()
  }

  function onRemoveKey() {
    removeKey()
    setDraftMode('demo')
    setKey('')
    setError(null)
  }

  return (
    <div className="dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>AI settings</h2>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <fieldset style={{ border: 'none' }}>
            <legend className="field-label" style={{ marginBottom: 8 }}>Mode</legend>
            <div className="radio-row">
              <label className="radio-option" data-checked={mode === 'demo'}>
                <input type="radio" name="ai-mode" value="demo" checked={mode === 'demo'} onChange={() => setDraftMode('demo')} />
                <span>
                  <strong>Demo</strong>
                  <small>Built-in fixtures with simulated streaming. No key, no requests to Anthropic.</small>
                </span>
              </label>
              <label className="radio-option" data-checked={mode === 'live'}>
                <input type="radio" name="ai-mode" value="live" checked={mode === 'live'} onChange={() => setDraftMode('live')} />
                <span>
                  <strong>Live</strong>
                  <small>Claude Opus 5.5 answers with your own API key.</small>
                </span>
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor={keyId} className="field-label">
              Anthropic API key {storedKey && <span className="ai-note">(saved for this tab: ••••{storedKey.slice(-4)})</span>}
            </label>
            <input
              id={keyId}
              className="input"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={storedKey ? 'Leave blank to keep the saved key' : 'sk-ant-…'}
              value={key}
              onChange={e => setKey(e.target.value)}
              aria-describedby={`${keyId}-help`}
            />
            <p id={`${keyId}-help`} className="ai-note" style={{ marginTop: 6 }}>
              Your key stays in this browser. It is kept in sessionStorage only, so it is cleared when this tab closes.
              It is never bundled or committed, and it is sent only to api.anthropic.com. Requests run in the browser,
              so use a key with a spend limit.
            </p>
          </div>

          {error && <p role="alert" className="ai-error">{error}</p>}

          <div className="dialog-actions">
            {storedKey && (
              <button type="button" className="btn btn-ghost" onClick={onRemoveKey}>Remove key</button>
            )}
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}
