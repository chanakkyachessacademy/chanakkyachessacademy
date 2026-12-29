'use client'

import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/providers/Theme'
import { Button } from '@/components/ui/button'
import { cn } from '@/utilities/ui'

interface ThemeToggleProps {
  className?: string
  size?: 'default' | 'sm' | 'icon'
}

export function ThemeToggle({ className, size = 'icon' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark' || theme === undefined

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={toggleTheme}
      className={cn(
        'relative rounded-full text-muted-foreground hover:text-foreground transition-all duration-200',
        className,
      )}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle Dark and Light Mode"
    >
      <Sun
        className={cn(
          'w-4 h-4 transition-all duration-300 transform',
          isDark ? 'rotate-90 scale-0 opacity-0 absolute' : 'rotate-0 scale-100 opacity-100',
        )}
      />
      <Moon
        className={cn(
          'w-4 h-4 transition-all duration-300 transform',
          isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0 absolute',
        )}
      />
    </Button>
  )
}
