import type { AiUsage } from '../model/types'
import { shouldShowUsage } from '../model/usage-visibility'

function fmt(n: number): string {
  return n.toLocaleString('en-US')
}

/** Small developer footer with token counts and cache hits from the API `usage` object. */
export function UsageFooter({ usage, label }: { usage: AiUsage | null; label: string }) {
  if (!usage || !shouldShowUsage()) return null
  const cache = usage.cacheReadTokens > 0
    ? ` · cache hit ${fmt(usage.cacheReadTokens)} tok`
    : usage.cacheWriteTokens > 0 ? ` · cache write ${fmt(usage.cacheWriteTokens)} tok` : ''
  return (
    <p className="ai-usage" aria-label={`${label} token usage`}>
      {label} · in {fmt(usage.inputTokens)} · out {fmt(usage.outputTokens)}{cache}
      {usage.estimated ? ' · estimated (demo)' : ''}
    </p>
  )
}
