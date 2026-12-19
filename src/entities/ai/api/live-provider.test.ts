import { describe, it, expect, vi } from 'vitest'
import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { createLiveProvider, CLAUDE_MODEL } from './live-provider'
import { AiError } from '../model/errors'
import type { AiRequest } from '../model/types'

const schema = z.object({ answer: z.string() })

const request: AiRequest = {
  feature: 'insights',
  system: 'stable instructions',
  userMessage: 'per-call data',
  maxTokens: 500,
  effort: 'medium',
  demo: () => '',
}

const usage = {
  input_tokens: 10, output_tokens: 5,
  cache_read_input_tokens: 4, cache_creation_input_tokens: 0,
}

function fakeMessage(overrides: Record<string, unknown> = {}) {
  return {
    id: 'msg_1', stop_reason: 'end_turn', parsed_output: null, usage,
    content: [{ type: 'text', text: 'hello' }],
    ...overrides,
  }
}

function fakeClient(impl: Partial<Record<'parse' | 'create' | 'stream', unknown>>) {
  return { messages: impl } as unknown as Anthropic
}

describe('createLiveProvider', () => {
  it('fails fast without a key', async () => {
    const provider = createLiveProvider('')
    await expect(provider.generate(request)).rejects.toMatchObject({ kind: 'missing-key' })
  })

  it('sends stable system prompt with cache_control and explicit effort, never disabled thinking', async () => {
    const parse = vi.fn().mockResolvedValue(fakeMessage({ parsed_output: { answer: 'yes' } }))
    const provider = createLiveProvider('sk-test', { client: fakeClient({ parse }) })

    const result = await provider.structured(request, schema)

    expect(result.value).toEqual({ answer: 'yes' })
    expect(result.usage.cacheReadTokens).toBe(4)
    const params = parse.mock.calls[0]![0]
    expect(params.model).toBe(CLAUDE_MODEL)
    expect(params.model).toBe('claude-opus-5-5')
    expect(params.system[0]).toMatchObject({
      type: 'text', text: 'stable instructions', cache_control: { type: 'ephemeral' },
    })
    expect(params.messages).toEqual([{ role: 'user', content: 'per-call data' }])
    expect(params.output_config.effort).toBe('medium')
    expect(params.output_config.format).toBeDefined()
    expect(params).not.toHaveProperty('thinking')
    expect(params).not.toHaveProperty('temperature')
  })

  it('rejects refusals before reading content', async () => {
    const parse = vi.fn().mockResolvedValue(fakeMessage({ stop_reason: 'refusal' }))
    const provider = createLiveProvider('sk-test', { client: fakeClient({ parse }) })
    await expect(provider.structured(request, schema)).rejects.toMatchObject({ kind: 'refused' })
  })

  it('reports truncated structured output', async () => {
    const parse = vi.fn().mockResolvedValue(fakeMessage({ stop_reason: 'max_tokens' }))
    const provider = createLiveProvider('sk-test', { client: fakeClient({ parse }) })
    await expect(provider.structured(request, schema)).rejects.toMatchObject({ kind: 'truncated' })
  })

  it('reports invalid-output when parsing produced nothing', async () => {
    const parse = vi.fn().mockResolvedValue(fakeMessage({ parsed_output: null }))
    const provider = createLiveProvider('sk-test', { client: fakeClient({ parse }) })
    const err = await provider.structured(request, schema).catch(e => e)
    expect(err).toBeInstanceOf(AiError)
    expect(err.kind).toBe('invalid-output')
  })

  it('streams text deltas and returns the final text and usage', async () => {
    const handlers: Record<string, (d: string) => void> = {}
    const stream = {
      on(event: string, cb: (d: string) => void) {
        handlers[event] = cb
        return stream
      },
      finalMessage: async () => {
        handlers.text?.('Hel')
        handlers.text?.('lo')
        return fakeMessage()
      },
    }
    const provider = createLiveProvider('sk-test', { client: fakeClient({ stream: vi.fn(() => stream) }) })

    const seen: string[] = []
    const result = await provider.stream(request, d => seen.push(d))

    expect(seen.join('')).toBe('Hello')
    expect(result.text).toBe('hello')
    expect(result.usage.inputTokens).toBe(10)
  })

  it('passes the abort signal through and maps abort to aborted', async () => {
    const controller = new AbortController()
    const create = vi.fn(async (_params: unknown, options: { signal?: AbortSignal }) => {
      expect(options.signal).toBe(controller.signal)
      throw Object.assign(new Error('aborted'), { name: 'AbortError' })
    })
    const provider = createLiveProvider('sk-test', { client: fakeClient({ create }) })
    controller.abort()
    await expect(provider.generate({ ...request, signal: controller.signal })).rejects.toBeInstanceOf(AiError)
  })
})
