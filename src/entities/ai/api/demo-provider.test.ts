import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { createDemoProvider } from './demo-provider'
import { AiError } from '../model/errors'
import type { AiRequest } from '../model/types'

const schema = z.object({ n: z.number() })
const fast = createDemoProvider({ latencyMs: 0, chunkDelayMs: 0, chunkSize: 2 })

const base: AiRequest = {
  feature: 'ask-your-data',
  system: 'sys',
  userMessage: 'question',
  maxTokens: 100,
  effort: 'low',
  demo: () => '{"n": 3}',
}

describe('createDemoProvider', () => {
  it('is in demo mode', () => {
    expect(fast.mode).toBe('demo')
  })

  it('validates structured demo output with the same schema as live', async () => {
    const result = await fast.structured(base, schema)
    expect(result.value).toEqual({ n: 3 })
    expect(result.usage.estimated).toBe(true)
  })

  it('rejects demo output that breaks the schema', async () => {
    const bad = { ...base, demo: () => '{"n": "three"}' }
    await expect(fast.structured(bad, schema)).rejects.toMatchObject({ kind: 'invalid-output' })
  })

  it('rejects demo output that is not JSON', async () => {
    const bad = { ...base, demo: () => 'not json' }
    await expect(fast.structured(bad, schema)).rejects.toBeInstanceOf(AiError)
  })

  it('streams chunks that reassemble to the full text', async () => {
    const text = 'one two three four five six seven'
    const chunks: string[] = []
    const result = await fast.stream({ ...base, demo: () => text }, c => chunks.push(c))
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.join('')).toBe(text)
    expect(result.text).toBe(text)
  })

  it('stops streaming when aborted', async () => {
    const controller = new AbortController()
    const slow = createDemoProvider({ latencyMs: 0, chunkDelayMs: 50, chunkSize: 1 })
    const chunks: string[] = []
    const run = slow.stream(
      { ...base, signal: controller.signal, demo: () => 'a b c d e f g h' },
      c => { chunks.push(c); controller.abort() },
    )
    await expect(run).rejects.toMatchObject({ kind: 'aborted' })
    expect(chunks.length).toBe(1)
  })
})
