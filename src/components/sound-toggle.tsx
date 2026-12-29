'use client'

import React, { useState, useEffect } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isSoundEnabled, setSoundEnabled, playMoveSound } from '@/lib/chess/sound'

interface SoundToggleProps {
  className?: string
  showLabel?: boolean
  size?: 'default' | 'sm' | 'icon'
}

export function SoundToggle({ className, showLabel = false, size = 'icon' }: SoundToggleProps) {
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    setEnabled(isSoundEnabled())

    const handleToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ enabled: boolean }>
      setEnabled(customEvent.detail.enabled)
    }

    window.addEventListener('chess-sound-toggle', handleToggle)
    return () => window.removeEventListener('chess-sound-toggle', handleToggle)
  }, [])

  const toggle = () => {
    const next = !enabled
    setEnabled(next)
    setSoundEnabled(next)
    if (next) {
      playMoveSound()
    }
  }

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={toggle}
      title={enabled ? 'Mute board sound effects' : 'Enable board sound effects'}
      aria-label={enabled ? 'Mute board sound effects' : 'Enable board sound effects'}
      className={className}
    >
      {enabled ? (
        <Volume2 className="w-4 h-4 text-emerald-500 transition-colors" />
      ) : (
        <VolumeX className="w-4 h-4 text-muted-foreground transition-colors" />
      )}
      {showLabel && (
        <span className="text-xs font-medium ml-1.5">
          {enabled ? 'Sound On' : 'Muted'}
        </span>
      )}
    </Button>
  )
}
