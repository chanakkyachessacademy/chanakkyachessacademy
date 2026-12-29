import React from 'react'
import { ChessLoader } from '@/components/ui/chess-loader'
import { academyConfig } from '@/config/academy.config'

export default function HomePageLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center relative overflow-hidden">
      {/* Ambient Brand Glow Circles */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[380px] bg-primary/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute -bottom-20 -right-20 w-[350px] h-[350px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Themed Lightweight Chess Loading Animation */}
      <ChessLoader
        size="lg"
        fullScreen
        message={academyConfig.name}
        subtext={`Loading ${academyConfig.name}...`}
      />
    </main>
  )
}
