import { AiError } from '../model/errors'
import type { AiProvider, AiRequest, AiTextResult, AiUsage } from '../model/types'

export interface DemoProviderOptions {
  /** Simulated time-to-first-token. Set to 0 in tests. */
  latencyMs?: number
  /** Simulated delay between streamed chunks. Set to 0 in tests. */
  chunkDelayMs?: number
  /** Words per streamed chunk. */
  chunkSize?: number
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new AiError('aborted'))
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(new AiError('aborted'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/** Rough token estimate (about four characters per token). Demo only. */
function estimate(request: AiRequest, output: string): AiUsage {
  return {
    inputTokens: Math.ceil((request.system.length + request.userMessage.length) / 4),
    outputTokens: Math.ceil(output.length / 4),
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    estimated: true,
  }
}

/**
 * Demo provider: no network, deterministic output from each feature's
 * fixture, and simulated latency and streaming. It runs the same schema
 * validation as the live provider, so the demo exercises the real code paths.
 */
export function createDemoProvider(options: DemoProviderOptions = {}): AiProvider {
  const { latencyMs = 350, chunkDelayMs = 18, chunkSize = 3 } = options

  return {
    mode: 'demo',

    async structured(request, schema) {
      await sleep(latencyMs, request.signal)
      const text = request.demo()
      let json: unknown
      try {
        json = JSON.parse(text)
      } catch {
        throw new AiError('invalid-output', ['demo fixture is not JSON'])
      }
      const parsed = schema.safeParse(json)
      if (!parsed.success) {
        throw new AiError('invalid-output', parsed.error.issues.map(i => i.message))
      }
      return { value: parsed.data, usage: estimate(request, text) }
    },

    async generate(request): Promise<AiTextResult> {
      await sleep(latencyMs, request.signal)
      const text = request.demo()
      return { text, stopReason: 'end_turn', usage: estimate(request, text) }
    },

    async stream(request, onText): Promise<AiTextResult> {
      await sleep(latencyMs, request.signal)
      const text = request.demo()
      const pieces = text.split(/(\s+)/)
      let chunk = ''
      let words = 0
      for (const piece of pieces) {
        chunk += piece
        if (/\S/.test(piece) && ++words >= chunkSize) {
          onText(chunk)
          chunk = ''
          words = 0
          await sleep(chunkDelayMs, request.signal)
        }
      }
      if (chunk) onText(chunk)
      return { text, stopReason: 'end_turn', usage: estimate(request, text) }
    },
  }
}
