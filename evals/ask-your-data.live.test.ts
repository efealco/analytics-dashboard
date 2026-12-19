/**
 * Live eval: the same cases against Claude, using your own API key.
 *
 *   export ANTHROPIC_API_KEY=sk-ant-...
 *   npm run eval:live
 *
 * It makes billed API calls, so it is skipped unless the key is set, and it
 * is not part of CI. Chart specs must still pass schema and catalog checks.
 */
import { describe, it, expect } from 'vitest'
import cases from './ask-your-data.cases.json'
import { askYourData } from '@/features/ai-ask-data/model/ask'
import { createLiveProvider } from '@/entities/ai/api/live-provider'
import { channelFixtures } from '@/test/mocks/fixtures/analytics'

const apiKey = process.env.ANTHROPIC_API_KEY ?? ''
const CHANNEL_NAMES = channelFixtures.map(row => row.source)

describe.runIf(apiKey)('ask-your-data eval (live Claude)', () => {
  const provider = createLiveProvider(apiKey)

  for (const testCase of cases.cases) {
    it(`"${testCase.question}"`, { timeout: 60_000 }, async () => {
      const { spec, usage } = await askYourData({
        question: testCase.question,
        channelNames: CHANNEL_NAMES,
        provider,
      })
      console.info(`in=${usage.inputTokens} out=${usage.outputTokens} cacheRead=${usage.cacheReadTokens} ${JSON.stringify(spec)}`)

      const want = testCase.expect as Record<string, unknown>
      for (const [field, value] of Object.entries(want)) {
        if (field === 'channels') {
          expect([...spec.filters.channels].sort()).toEqual([...(value as string[])].sort())
        } else {
          expect((spec as unknown as Record<string, unknown>)[field]).toBe(value)
        }
      }
    })
  }
})
