import type { Metadata } from 'next'
import React from 'react'
import { academyConfig } from '@/config/academy.config'

export const metadata: Metadata = {
  title: `Video Classes & Tactical Lectures | ${academyConfig.name}`,
  description: `Watch in-depth chess video lessons covering opening repertoire, middlegame tactical patterns, and endgame techniques by ${academyConfig.name}.`,
}

export default function VideoClassesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
