import { AcademyGallery } from '@/components/academy-gallery'
import { AcademyHero, AcademyTeam, CoachingFees, Branches } from '@/components/academy-details'
import { PlatformFeaturesSection } from '@/components/platform-features'
import { LearningRoadmapSection } from '@/components/learning-roadmap'
import { UpcomingEventsSection } from '@/components/upcoming-events'
import { FaqSection } from '@/components/faq-section'
import { ContactSection } from '@/components/contact-section'

import { DailyPuzzle } from '@/components/daily-puzzle'
import { fetchDailyPuzzle } from './fetchDailyPuzzle'
import { academyConfig } from '@/config/academy.config'
import { getServerSideURL } from '@/utilities/getURL'

export const revalidate = 600

export default async function Page() {
  const dailyPuzzle = await fetchDailyPuzzle()
  const siteUrl = getServerSideURL()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: academyConfig.name,
    alternateName: academyConfig.shortName,
    url: siteUrl,
    logo: `${siteUrl}${academyConfig.branding.logo}`,
    description: academyConfig.tagline,
    address: {
      '@type': 'PostalAddress',
      addressLocality: academyConfig.contact.city,
      addressCountry: academyConfig.contact.country,
    },
    employee: {
      '@type': 'Person',
      name: academyConfig.coach.name,
      jobTitle: academyConfig.coach.title,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: academyConfig.contact.phone,
      contactType: 'customer support',
      email: academyConfig.contact.email,
    },
    sameAs: [
      academyConfig.contact.website,
      academyConfig.social.youtube,
      academyConfig.social.facebook,
      academyConfig.social.instagram,
    ].filter(Boolean),
  }

  return (
    <main className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AcademyHero />
      <AcademyGallery preview />
      <CoachingFees />
      <AcademyTeam />
      <Branches />
      <DailyPuzzle puzzle={dailyPuzzle} />
      <UpcomingEventsSection />
      <PlatformFeaturesSection />
      <LearningRoadmapSection />
      <FaqSection />
      <ContactSection />
    </main>
  )
}
