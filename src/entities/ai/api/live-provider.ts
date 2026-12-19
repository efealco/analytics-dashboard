import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { z } from 'zod'
import { AiError, toAiError } from '../model/errors'
import type { AiProvider, AiRequest, AiTextResult, AiUsage } from '../model/types'

export const CLAUDE_MODEL = 'claude-opus-5-5'

function toUsage(u: Anthropic.Usage): AiUsage {
  return {
    inputTokens: u.input_tokens,
    outputTokens: u.output_tokens,
    cacheReadTokens: u.cache_read_input_tokens ?? 0,
    cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
    estimated: false,
  }
}

function textOf(message: Anthropic.Message): string {
  return message.content
    .flatMap(block => (block.type === 'text' ? [block.text] : []))
    .join('')
}

/** Shared request body. The stable system prompt is the cacheable prefix. */
function baseParams(request: AiRequest) {
  return {
    model: CLAUDE_MODEL,
    max_tokens: request.maxTokens,
    system: [
      { type: 'text' as const, text: request.system, cache_control: { type: 'ephemeral' as const } },
    ],
    messages: [{ role: 'user' as const, content: request.userMessage }],
    output_config: { effort: request.effort },
  }
}

/** Refusals and truncation are checked before any content is read. */
function assertUsable(stopReason: string | null, structured: boolean): void {
  if (stopReason === 'refusal') throw new AiError('refused')
  if (structured && stopReason === 'max_tokens') throw new AiError('truncated')
}

export interface LiveProviderOptions {
  /** Injected in tests; by default a client is created from the key. */
  client?: Anthropic
}

/**
 * Bring-your-own-key provider. The key lives only in the visitor's browser
 * and requests go straight to api.anthropic.com.
 */
export function createLiveProvider(apiKey: string, options: LiveProviderOptions = {}): AiProvider {
  let client: Anthropic | undefined = options.client

  const getClient = (): Anthropic => {
    if (!apiKey) throw new AiError('missing-key')
    client ??= new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true,
      maxRetries: 2,
      timeout: 60_000,
    })
    return client
  }

  return {
    mode: 'live',

    async structured<T>(request: AiRequest, schema: z.ZodType<T>) {
      try {
        const message = await getClient().messages.parse(
          {
            ...baseParams(request),
            output_config: { effort: request.effort, format: zodOutputFormat(schema) },
          },
          { signal: request.signal },
        )
        assertUsable(message.stop_reason, true)
        if (message.parsed_output == null) throw new AiError('invalid-output')
        return { value: message.parsed_output as T, usage: toUsage(message.usage) }
      } catch (error) {
        throw toAiError(error)
      }
    },

    async generate(request: AiRequest): Promise<AiTextResult> {
      try {
        const message = await getClient().messages.create(baseParams(request), { signal: request.signal })
        assertUsable(message.stop_reason, false)
        return { text: textOf(message), stopReason: message.stop_reason, usage: toUsage(message.usage) }
      } catch (error) {
        throw toAiError(error)
      }
    },

    async stream(request: AiRequest, onText: (delta: string) => void): Promise<AiTextResult> {
      try {
        const stream = getClient()
          .messages.stream(baseParams(request), { signal: request.signal })
          .on('text', delta => onText(delta))
        const message = await stream.finalMessage()
        assertUsable(message.stop_reason, false)
        return { text: textOf(message), stopReason: message.stop_reason, usage: toUsage(message.usage) }
      } catch (error) {
        throw toAiError(error)
      }
    },
  }
}
