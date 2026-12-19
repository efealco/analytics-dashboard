import { describe, it, expect } from 'vitest'
import Anthropic from '@anthropic-ai/sdk'
import { AiError, toAiError } from './errors'

const headers = new Headers()

describe('toAiError', () => {
  it('maps typed SDK errors to friendly kinds', () => {
    expect(toAiError(new Anthropic.AuthenticationError(401, undefined, 'bad key', headers)).kind).toBe('auth')
    expect(toAiError(new Anthropic.PermissionDeniedError(403, undefined, 'no', headers)).kind).toBe('auth')
    expect(toAiError(new Anthropic.RateLimitError(429, undefined, 'slow', headers)).kind).toBe('rate-limit')
    expect(toAiError(new Anthropic.BadRequestError(400, undefined, 'bad', headers)).kind).toBe('bad-request')
    expect(toAiError(new Anthropic.APIConnectionError({ message: 'offline' })).kind).toBe('network')
    expect(toAiError(new Anthropic.APIUserAbortError()).kind).toBe('aborted')
  })

  it('falls back to unknown for other errors', () => {
    expect(toAiError(new Error('boom')).kind).toBe('unknown')
    expect(toAiError('nope').kind).toBe('unknown')
  })

  it('returns AiError instances unchanged', () => {
    const original = new AiError('refused')
    expect(toAiError(original)).toBe(original)
  })

  it('carries user-facing copy, not raw SDK messages', () => {
    const error = toAiError(new Anthropic.AuthenticationError(401, undefined, 'sk-ant-secret-value', headers))
    expect(error.message).not.toContain('sk-ant')
    expect(error.message).toMatch(/rejected/)
  })
})
