'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Palette, Check } from 'lucide-react'
import { useTheme } from '@/providers/Theme'
import { THEME_PRESET_OPTIONS, type ThemePreset } from '@/config/academy.config'
import { cn } from '@/utilities/ui'

interface ThemePresetPickerProps {
  className?: string
  compact?: boolean
}

export function ThemePresetPicker({ className, compact = false }: ThemePresetPickerProps) {
  const { preset, setPreset } = useTheme()
  const [open, setOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (compact) {
    return (
      <div className={cn('flex items-center gap-1.5', className)}>
        {THEME_PRESET_OPTIONS.map((opt) => {
          const isSelected = preset === opt.id
          return (
            <button
              key={opt.id}
              onClick={() => setPreset(opt.id as ThemePreset)}
              title={opt.name}
              className={cn(
                'w-5 h-5 rounded-full transition-transform duration-150 flex items-center justify-center',
                isSelected ? 'scale-110 ring-2 ring-foreground/40' : 'opacity-70 hover:opacity-100 hover:scale-105',
              )}
              style={{ backgroundColor: opt.accentHex }}
            >
              {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('relative', className)} ref={pickerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors border border-transparent hover:border-border"
        title="Theme Accent Color"
        aria-label="Theme Accent Color"
      >
        <Palette className="w-3.5 h-3.5 text-primary" />
        <span className="hidden sm:inline text-[11px]">Theme</span>
        <span
          className="w-2.5 h-2.5 rounded-full inline-block border border-black/20"
          style={{
            backgroundColor:
              THEME_PRESET_OPTIONS.find((o) => o.id === preset)?.accentHex || '#f59e0b',
          }}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl bg-popover text-popover-foreground border border-border/80 shadow-xl p-3 z-50 animate-in fade-in-0 zoom-in-95 backdrop-blur-xl">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Brand Accent Color
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_PRESET_OPTIONS.map((opt) => {
              const isSelected = preset === opt.id
              return (
                <button
                  key={opt.id}
                  onClick={() => {
                    setPreset(opt.id as ThemePreset)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors text-left',
                    isSelected
                      ? 'bg-primary/15 text-primary font-bold'
                      : 'hover:bg-muted text-foreground/80 hover:text-foreground',
                  )}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10 shadow-xs"
                    style={{ backgroundColor: opt.accentHex }}
                  />
                  <span className="truncate">{opt.name.replace(/(Royal |Cyber )/, '')}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
