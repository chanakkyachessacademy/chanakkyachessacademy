import type { ThemePreset } from '@/config/academy.config'

export type Theme = 'dark' | 'light'

export interface ThemeContextType {
  theme?: Theme | null
  setTheme: (theme: Theme | null) => void
  preset: ThemePreset
  setPreset: (preset: ThemePreset) => void
  toggleTheme: () => void
}

export function themeIsValid(string: null | string): string is Theme {
  return string ? ['dark', 'light'].includes(string) : false
}
