import { nextPreference, useThemeStore } from '../model/theme-store'
import type { ThemePreference } from '../model/theme-store'

const LABEL: Record<ThemePreference, string> = {
  system: 'Auto',
  light: 'Light',
  dark: 'Dark',
}

export function ThemeToggle() {
  const preference = useThemeStore(s => s.preference)
  const setPreference = useThemeStore(s => s.setPreference)
  const next = nextPreference(preference)

  return (
    <button
      type="button"
      className="btn btn-small"
      onClick={() => setPreference(next)}
      aria-label={`Theme: ${LABEL[preference]}. Switch to ${LABEL[next]}.`}
      title={`Theme: ${LABEL[preference]}`}
    >
      <span aria-hidden="true">{preference === 'dark' ? '☾' : preference === 'light' ? '☀' : '◐'}</span>
      {LABEL[preference]}
    </button>
  )
}
