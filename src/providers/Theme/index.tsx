'use client'

import React, { createContext, useCallback, use, useEffect, useState } from 'react'

import type { Theme, ThemeContextType } from './types'
import { themeLocalStorageKey, presetLocalStorageKey, defaultTheme, getImplicitPreference } from './shared'
import { academyConfig, THEME_PRESETS, type ThemePreset } from '@/config/academy.config'
import canUseDOM from '@/utilities/canUseDOM'

const initialContext: ThemeContextType = {
  setTheme: () => null,
  theme: undefined,
  preset: academyConfig.theme.preset,
  setPreset: () => null,
  toggleTheme: () => null,
}

const ThemeContext = createContext<ThemeContextType>(initialContext)

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<Theme | null | undefined>(undefined)
  const [preset, setPresetState] = useState<ThemePreset>(academyConfig.theme.preset)

  const applyThemeToDOM = useCallback((t: Theme) => {
    if (!canUseDOM) return
    document.documentElement.setAttribute('data-theme', t)
    if (t === 'dark') {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.add('light')
      document.documentElement.classList.remove('dark')
    }

    const storedPreset = (window.localStorage.getItem(presetLocalStorageKey) as ThemePreset | null) || academyConfig.theme.preset
    const colors =
      storedPreset === 'custom' && academyConfig.theme.customColors
        ? academyConfig.theme.customColors
        : THEME_PRESETS[storedPreset as Exclude<ThemePreset, 'custom'>] || THEME_PRESETS.gold

    const isLight = t === 'light'
    const primaryColor = isLight && colors.primaryLight ? colors.primaryLight : colors.primary
    const primaryFg = isLight ? '0 0% 100%' : colors.primaryForeground
    document.documentElement.style.setProperty('--primary', primaryColor)
    document.documentElement.style.setProperty('--primary-foreground', primaryFg)
    document.documentElement.style.setProperty('--ring', primaryColor)
    document.documentElement.style.setProperty('--theme-hue-rotate', colors.hueRotate || '0deg')
  }, [])

  const applyPresetToDOM = useCallback((p: ThemePreset) => {
    if (!canUseDOM) return
    const colors =
      p === 'custom' && academyConfig.theme.customColors
        ? academyConfig.theme.customColors
        : THEME_PRESETS[p as Exclude<ThemePreset, 'custom'>] || THEME_PRESETS.gold

    const isLight = document.documentElement.getAttribute('data-theme') === 'light'
    const primaryColor = isLight && colors.primaryLight ? colors.primaryLight : colors.primary
    const primaryFg = isLight ? '0 0% 100%' : colors.primaryForeground

    document.documentElement.style.setProperty('--primary', primaryColor)
    document.documentElement.style.setProperty('--primary-foreground', primaryFg)
    document.documentElement.style.setProperty('--ring', primaryColor)
    document.documentElement.style.setProperty('--theme-hue-rotate', colors.hueRotate || '0deg')
  }, [])

  const setTheme = useCallback(
    (themeToSet: Theme | null) => {
      if (!canUseDOM) return

      if (themeToSet === null) {
        window.localStorage.removeItem(themeLocalStorageKey)
        const implicit = getImplicitPreference() || defaultTheme
        setThemeState(implicit)
        applyThemeToDOM(implicit)
      } else {
        window.localStorage.setItem(themeLocalStorageKey, themeToSet)
        setThemeState(themeToSet)
        applyThemeToDOM(themeToSet)
      }
    },
    [applyThemeToDOM],
  )

  const setPreset = useCallback(
    (presetToSet: ThemePreset) => {
      if (!canUseDOM) return
      window.localStorage.setItem(presetLocalStorageKey, presetToSet)
      setPresetState(presetToSet)
      applyPresetToDOM(presetToSet)
    },
    [applyPresetToDOM],
  )

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(nextTheme)
  }, [theme, setTheme])

  useEffect(() => {
    if (!canUseDOM) return

    // 1. Theme sync
    const storedTheme = window.localStorage.getItem(themeLocalStorageKey) as Theme | null
    const effectiveTheme: Theme =
      storedTheme && ['dark', 'light'].includes(storedTheme)
        ? storedTheme
        : getImplicitPreference() || defaultTheme

    setThemeState(effectiveTheme)
    applyThemeToDOM(effectiveTheme)

    // 2. Preset sync
    const storedPreset = window.localStorage.getItem(presetLocalStorageKey) as ThemePreset | null
    const effectivePreset =
      storedPreset && Object.keys(THEME_PRESETS).includes(storedPreset)
        ? storedPreset
        : academyConfig.theme.preset

    setPresetState(effectivePreset)
    applyPresetToDOM(effectivePreset)
  }, [applyThemeToDOM, applyPresetToDOM])

  return (
    <ThemeContext value={{ theme, setTheme, preset, setPreset, toggleTheme }}>
      {children}
    </ThemeContext>
  )
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
