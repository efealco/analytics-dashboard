import { useEffect, useState } from 'react'
import { resolveTheme, useThemeStore } from './theme-store'

const QUERY = '(prefers-color-scheme: dark)'

/** Applies the resolved theme to <html data-theme>, following the OS when set to "system". */
export function useApplyTheme(): void {
  const preference = useThemeStore(s => s.preference)
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(QUERY).matches,
  )

  useEffect(() => {
    const media = window.matchMedia(QUERY)
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = resolveTheme(preference, systemDark)
  }, [preference, systemDark])
}
