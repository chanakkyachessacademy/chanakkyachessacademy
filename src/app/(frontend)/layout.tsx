import type { Metadata } from 'next'
import { AcademyDocument } from '@/components/academy-document'

import React from 'react'

import { Footer } from '@/Footer/Component'
import { Navbar } from '@/components/navbar'
import { AICoachWidget } from '@/components/ai/ai-coach-widget'
import { AIAvailabilityProvider } from '@/components/ai/availability'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

import './globals.css'
import { getServerSideURL } from '@/utilities/getURL'
import { academyConfig } from '@/config/academy.config'
import { academyBranding } from '@/lib/academy/branding'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { colors: brandColors, display } = await academyBranding()

  return (
    <AcademyDocument brandColors={brandColors}>
      <AIAvailabilityProvider>
        <Navbar brand={display} />
        <div className="flex-1 min-h-screen">{children}</div>
        <AICoachWidget />
        <Footer brand={display} />
      </AIAvailabilityProvider>
    </AcademyDocument>
  )
}

const defaultMetadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  title: {
    default: academyConfig.name,
    template: `%s | ${academyConfig.name}`,
  },
  description: academyConfig.tagline,
  keywords: [
    'chess academy',
    academyConfig.name,
    `${academyConfig.contact.city} chess coaching`,
    `${academyConfig.coach.name} chess instructor`,
    `chess classes ${academyConfig.contact.city}`,
    'online chess coaching',
    'chess tactics and puzzles',
    '1-on-1 private chess coaching',
    'chess courses',
    'play chess online',
    'daily chess puzzles',
    'Stockfish chess analysis',
    'learn chess online',
  ],
  authors: [{ name: academyConfig.coach.name, url: getServerSideURL() }],
  creator: academyConfig.name,
  publisher: academyConfig.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: getServerSideURL(),
  },
  manifest: '/manifest.webmanifest',
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
    title: academyConfig.name,
    description: academyConfig.tagline,
    images: [`${getServerSideURL()}/website-template-OG.webp`],
  },
}

export async function generateMetadata(): Promise<Metadata> {
  const { name, host } = await academyBranding()
  const origin = host ? `https://${host}` : getServerSideURL()
  return { ...defaultMetadata, metadataBase: new URL(origin),
    title: { default: name, template: `%s | ${name}` }, alternates: { canonical: origin } }
}
