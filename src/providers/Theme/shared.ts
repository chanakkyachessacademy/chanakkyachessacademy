import type { Theme } from './types'

export const themeLocalStorageKey = 'payload-theme'
export const presetLocalStorageKey = 'academy-theme-preset'

export const defaultTheme: Theme = 'dark'

export const getImplicitPreference = (): Theme | null => {
  if (typeof window === 'undefined') return null
  const mediaQuery = '(prefers-color-scheme: dark)'
  const mql = window.matchMedia(mediaQuery)
  const hasImplicitPreference = typeof mql.matches === 'boolean'

  if (hasImplicitPreference) {
    return mql.matches ? 'dark' : 'light'
  }

  return null
}
