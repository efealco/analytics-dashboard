import { describe, it, expect } from 'vitest'
import { askYourData } from './ask'
import { createDemoProvider, AiError } from '@/entities/ai'
import type { AiProvider, AiRequest } from '@/entities/ai'
import { channelFixtures } from '@/test/mocks/fixtures/analytics'
import { demoChartSpec } from './demo-responder'
import { buildAskSystemPrompt } from './prompt'

const CHANNELS = channelFixtures.map(c => c.source)
const provider = createDemoProvider({ latencyMs: 0, chunkDelayMs: 0 })

/** A provider that returns whatever JSON the test supplies. */
function providerReturning(json: unknown): AiProvider {
  return {
    mode: 'live',
    structured: async (_req: AiRequest, schema) => {
      const parsed = schema.safeParse(json)
      if (!parsed.success) throw new AiError('invalid-output')
      return { value: parsed.data, usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0, estimated: false } }
    },
    generate: async () => { throw new Error('unused') },
    stream: async () => { throw new Error('unused') },
  }
}

describe('askYourData', () => {
  it('returns a validated spec from the demo provider', async () => {
    const { spec, usage } = await askYourData({ question: 'Which channel converts best?', channelNames: CHANNELS, provider })
    expect(spec.dimension).toBe('channel')
    expect(spec.metric).toBe('channel_conversion')
    expect(usage.estimated).toBe(true)
  })

  it('rejects an empty question before calling the provider', async () => {
    await expect(askYourData({ question: '   ', channelNames: CHANNELS, provider })).rejects.toMatchObject({ kind: 'bad-request' })
  })

  it('turns a schema-valid but catalog-invalid answer into invalid-spec', async () => {
    const wrong = { ...demoChartSpec('revenue', CHANNELS), chartType: 'bar' }
    const err = await askYourData({
      question: 'x', channelNames: CHANNELS, provider: providerReturning(wrong),
    }).catch(e => e)
    expect(err).toBeInstanceOf(AiError)
    expect(err.kind).toBe('invalid-spec')
    expect(err.details.length).toBeGreaterThan(0)
  })

  it('passes stable system prompt and the question as the user message', async () => {
    const seen: AiRequest[] = []
    const spy: AiProvider = {
      ...provider,
      structured: async (req, schema) => {
        seen.push(req)
        return provider.structured(req, schema)
      },
    }
    await askYourData({ question: '  Revenue please ', channelNames: CHANNELS, provider: spy })
    expect(seen[0]!.system).toBe(buildAskSystemPrompt(CHANNELS))
    expect(seen[0]!.userMessage).toBe('Revenue please')
    expect(seen[0]!.effort).toBe('low')
  })
})
