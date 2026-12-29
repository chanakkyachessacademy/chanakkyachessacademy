'use client'

import React from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BOARD_THEMES,
  BoardThemeKey,
  saveBoardTheme,
} from '@/lib/chess/board-themes'
import { Palette } from 'lucide-react'
import { cn } from '@/utilities/ui'

interface BoardThemeSelectorProps {
  currentTheme: BoardThemeKey
  onThemeChange: (theme: BoardThemeKey) => void
  className?: string
  compact?: boolean
}

export function BoardThemeSelector({
  currentTheme,
  onThemeChange,
  className,
  compact = false,
}: BoardThemeSelectorProps) {
  const handleChange = (val: string) => {
    const key = val as BoardThemeKey
    if (BOARD_THEMES[key]) {
      saveBoardTheme(key)
      onThemeChange(key)
    }
  }

  const themeList = Object.values(BOARD_THEMES)

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Select value={currentTheme} onValueChange={handleChange}>
        <SelectTrigger
          className={cn(
            'h-8 text-xs font-medium rounded-lg border-border/80 bg-background/80 hover:bg-muted transition-colors gap-2',
            compact ? 'w-auto px-2.5' : 'min-w-[150px]'
          )}
          title="Change chessboard color theme"
        >
          <div className="flex items-center gap-2">
            <Palette className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">Theme:</span>
            <div className="flex items-center gap-1.5">
              <span className="flex h-3 w-3 overflow-hidden rounded-sm border border-border/50">
                <span
                  className="w-1/2 h-full"
                  style={{ backgroundColor: BOARD_THEMES[currentTheme]?.dark }}
                />
                <span
                  className="w-1/2 h-full"
                  style={{ backgroundColor: BOARD_THEMES[currentTheme]?.light }}
                />
              </span>
              <span className="truncate">{BOARD_THEMES[currentTheme]?.name || 'Theme'}</span>
            </div>
          </div>
        </SelectTrigger>

        <SelectContent align="end" className="text-xs">
          {themeList.map((t) => (
            <SelectItem key={t.id} value={t.id} className="cursor-pointer">
              <div className="flex items-center gap-2.5 py-0.5">
                <span className="flex h-3.5 w-3.5 overflow-hidden rounded-sm border border-border/60 shadow-xs">
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: t.previewDark }}
                  />
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: t.previewLight }}
                  />
                </span>
                <span className="font-medium text-foreground">{t.name}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
export default BoardThemeSelector
