import { AiError } from '@/entities/ai'
import type { AiProvider, AiUsage } from '@/entities/ai'
import { chartSpecSchema, validateChartSpec } from './chart-spec'
import type { ValidChartSpec } from './chart-spec'
import { demoChartSpec } from './demo-responder'
import { buildAskSystemPrompt } from './prompt'

export interface AskInput {
  question: string
  channelNames: readonly string[]
  provider: AiProvider
  signal?: AbortSignal | undefined
}

export interface AskResult {
  spec: ValidChartSpec
  usage: AiUsage
}

/**
 * Natural language -> chart spec. The provider returns a schema-validated
 * object; this function then checks it against the real catalog and channels.
 */
export async function askYourData({ question, channelNames, provider, signal }: AskInput): Promise<AskResult> {
  const trimmed = question.trim()
  if (!trimmed) throw new AiError('bad-request', ['question is empty'])

  const { value, usage } = await provider.structured(
    {
      feature: 'ask-your-data',
      system: buildAskSystemPrompt(channelNames),
      userMessage: trimmed,
      maxTokens: 1024,
      effort: 'low',
      signal,
      demo: () => JSON.stringify(demoChartSpec(trimmed, channelNames)),
    },
    chartSpecSchema,
  )

  const validation = validateChartSpec(value, channelNames)
  if (!validation.ok) throw new AiError('invalid-spec', validation.issues)
  return { spec: validation.spec, usage }
}
