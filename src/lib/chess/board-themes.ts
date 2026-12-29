import { academyConfig } from '@/config/academy.config'

export type BoardThemeKey = 'tournament' | 'wood' | 'slate' | 'amber' | 'midnight'

export interface BoardTheme {
  id: BoardThemeKey
  name: string
  dark: string
  light: string
  previewDark: string
  previewLight: string
  description?: string
}

export const BOARD_THEMES: Record<BoardThemeKey, BoardTheme> = {
  tournament: {
    id: 'tournament',
    name: 'Tournament Green',
    dark: '#769656',
    light: '#eeeed2',
    previewDark: '#769656',
    previewLight: '#eeeed2',
    description: 'Official FIDE & tournament standard green & buff',
  },
  wood: {
    id: 'wood',
    name: 'Classic Walnut',
    dark: '#b58863',
    light: '#f0d9b5',
    previewDark: '#b58863',
    previewLight: '#f0d9b5',
    description: 'Traditional handcrafted wooden board texture',
  },
  slate: {
    id: 'slate',
    name: 'Cool Slate',
    dark: '#475569',
    light: '#94a3b8',
    previewDark: '#475569',
    previewLight: '#94a3b8',
    description: 'Modern minimalist grey & slate finish',
  },
  amber: {
    id: 'amber',
    name: 'Royal Amber',
    dark: '#92400e',
    light: '#fef3c7',
    previewDark: '#92400e',
    previewLight: '#fef3c7',
    description: 'Academy signature golden amber & cream',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Dark',
    dark: '#1e293b',
    light: '#475569',
    previewDark: '#1e293b',
    previewLight: '#475569',
    description: 'High contrast dark-mode aesthetic',
  },
}

export const DEFAULT_BOARD_THEME: BoardThemeKey =
  (academyConfig.theme.defaultBoardTheme as BoardThemeKey) || 'tournament'

export const BOARD_THEME_STORAGE_KEY = 'fm_chess_board_theme'

export function getSavedBoardTheme(): BoardThemeKey {
  if (typeof window === 'undefined') return DEFAULT_BOARD_THEME
  try {
    const saved = localStorage.getItem(BOARD_THEME_STORAGE_KEY) as BoardThemeKey
    if (saved && BOARD_THEMES[saved]) return saved
  } catch {
    // LocalStorage fallback
  }
  return DEFAULT_BOARD_THEME
}

export function saveBoardTheme(themeKey: BoardThemeKey) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, themeKey)
  } catch {
    // LocalStorage fallback
  }
}
