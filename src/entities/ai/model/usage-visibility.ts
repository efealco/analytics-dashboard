/** Usage is shown in development builds, or with ?debug in the URL. */
export function shouldShowUsage(): boolean {
  if (import.meta.env.DEV) return true
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
}
