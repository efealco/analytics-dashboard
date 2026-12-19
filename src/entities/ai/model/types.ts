import type { z } from 'zod'

export type AiFeature = 'ask-your-data' | 'insights' | 'anomaly-explanation'
export type AiEffort = 'low' | 'medium' | 'high'
export type AiMode = 'demo' | 'live'

export interface AiUsage {
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  /** True when the numbers are estimates (demo mode), not billed usage. */
  estimated: boolean
}

export interface AiRequest {
  feature: AiFeature
  /**
   * Stable instructions. Keep this byte-identical between calls so the
   * prompt cache can hit; it is always sent before the per-call content.
   */
  system: string
  /** Per-call content: the question, or the serialized dashboard data. */
  userMessage: string
  maxTokens: number
  effort: AiEffort
  signal?: AbortSignal | undefined
  /**
   * Deterministic output used in demo mode. Structured requests return JSON
   * text, which goes through the same schema validation as a live response.
   */
  demo: () => string
}

export interface AiTextResult {
  text: string
  stopReason: string | null
  usage: AiUsage
}

export interface AiStructuredResult<T> {
  value: T
  usage: AiUsage
}

/**
 * Provider abstraction. The app only talks to this interface, so the demo
 * provider (deterministic, no network) and the live provider (Anthropic SDK,
 * bring-your-own key) are interchangeable.
 */
export interface AiProvider {
  readonly mode: AiMode
  structured<T>(request: AiRequest, schema: z.ZodType<T>): Promise<AiStructuredResult<T>>
  generate(request: AiRequest): Promise<AiTextResult>
  stream(request: AiRequest, onText: (delta: string) => void): Promise<AiTextResult>
}
