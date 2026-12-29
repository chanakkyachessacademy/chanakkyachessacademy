'use client'

import React, { useEffect } from 'react'

import { HeaderThemeProvider } from './HeaderTheme'
import { ThemeProvider } from './Theme'

export const Providers: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  useEffect(() => {
    document.documentElement.dataset.appReady = 'true'
    return () => { delete document.documentElement.dataset.appReady }
  }, [])
  return (
    <ThemeProvider>
      <HeaderThemeProvider>{children}</HeaderThemeProvider>
    </ThemeProvider>
  )
}
