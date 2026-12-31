import { academyMetadata } from '@/utilities/academyMetadata'
import { FaqSection } from '@/components/faq-section'

export const metadata = academyMetadata(
  '/faq',
  'Chess Coaching FAQs',
  'Find answers to common questions about joining Chanakkya Chess Academy, coaching options and classes for children.',
)

export default function Page() {
  return (
    <main className="pt-24">
      <FaqSection />
    </main>
  )
}
