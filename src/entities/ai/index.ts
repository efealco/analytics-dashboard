export type {
  AiEffort, AiFeature, AiMode, AiProvider, AiRequest,
  AiStructuredResult, AiTextResult, AiUsage,
} from './model/types'
export { AiError, AI_ERROR_COPY, toAiError } from './model/errors'
export type { AiErrorKind } from './model/errors'
export { useAiSettings } from './model/settings-store'
export { createDemoProvider } from './api/demo-provider'
export { createLiveProvider, CLAUDE_MODEL } from './api/live-provider'
export { UsageFooter } from './ui/UsageFooter'
export { shouldShowUsage } from './model/usage-visibility'
export { AI_ERROR_COPY as AI_ERROR_MESSAGES } from './model/errors'
export { useAiProvider } from './api/use-ai-provider'
