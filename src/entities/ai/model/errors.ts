import Anthropic from '@anthropic-ai/sdk'

export type AiErrorKind =
  | 'missing-key'
  | 'auth'
  | 'rate-limit'
  | 'network'
  | 'bad-request'
  | 'refused'
  | 'truncated'
  | 'invalid-output'
  | 'invalid-spec'
  | 'aborted'
  | 'unknown'

/** Short, user-facing copy for each failure mode. */
export const AI_ERROR_COPY: Record<AiErrorKind, string> = {
  'missing-key': 'Live mode needs your Anthropic API key. Add it in AI settings, or switch back to demo mode.',
  auth: 'Anthropic rejected this API key. Check the key in AI settings.',
  'rate-limit': 'Rate limit reached. Wait a moment and try again.',
  network: 'Could not reach api.anthropic.com. Check your connection and try again.',
  'bad-request': 'The request was rejected by the API. Try a shorter or different question.',
  refused: 'The model declined to answer this request. Try rephrasing it.',
  truncated: 'The answer was cut off before it finished. Try a narrower question.',
  'invalid-output': 'The model returned an answer in an unexpected shape. Try again.',
  'invalid-spec': 'The model proposed a chart that does not match this dashboard\'s data.',
  aborted: 'Request cancelled.',
  unknown: 'Something went wrong while contacting the AI provider.',
}

export class AiError extends Error {
  readonly kind: AiErrorKind
  /** Extra detail for developers, e.g. validation issues. Never shown verbatim. */
  readonly details: string[]

  constructor(kind: AiErrorKind, details: string[] = []) {
    super(AI_ERROR_COPY[kind])
    this.name = 'AiError'
    this.kind = kind
    this.details = details
  }
}

/** Maps SDK exceptions to AiError kinds. Never string-matches messages. */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error
  if (error instanceof Anthropic.APIUserAbortError) return new AiError('aborted')
  if (error instanceof Anthropic.AuthenticationError) return new AiError('auth')
  if (error instanceof Anthropic.PermissionDeniedError) return new AiError('auth')
  if (error instanceof Anthropic.RateLimitError) return new AiError('rate-limit')
  if (error instanceof Anthropic.BadRequestError) return new AiError('bad-request')
  if (error instanceof Anthropic.APIConnectionError) return new AiError('network')
  return new AiError('unknown')
}
