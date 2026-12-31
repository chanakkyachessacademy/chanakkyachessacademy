import { academyMetadata } from '@/utilities/academyMetadata'
import { AcademyGallery } from '@/components/achievement-photos'
import { AcademyHero, AcademyTeam, CoachingFees, Branches } from '@/components/academy-details'
import { academyConfig } from '@/config/academy.config'
import { getServerSideURL } from '@/utilities/getURL'

export const metadata = academyMetadata(
  '/',
  'Chess Classes in Neyveli, Vadalur & Online',
  'Learn chess with FIDE Master Ananchaperumal Pavanasam and his team. Explore classes for ages 4–17 in Tamil Nadu and online, compare fees and request a trial.',
)

export const revalidate = 600

export default async function Page() {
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
      addressRegion: academyConfig.contact.state,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <AcademyHero />
      <AcademyTeam />
      <AcademyGallery preview />
      <Branches />
      <CoachingFees />
    </main>
  )
}
