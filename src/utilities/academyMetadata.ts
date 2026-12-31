import type { Metadata } from 'next'
import { academyConfig } from '@/config/academy.config'

export function academyMetadata(path: string, title: string, description: string): Metadata {
  const socialTitle = title + ' | ' + academyConfig.name
  const images = [{ url: '/chanakkya-hero.webp', alt: academyConfig.name }]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: academyConfig.name,
      url: path,
      title: socialTitle,
      description,
      images,
    },
    twitter: { card: 'summary', title: socialTitle, description, images },
  }
}
