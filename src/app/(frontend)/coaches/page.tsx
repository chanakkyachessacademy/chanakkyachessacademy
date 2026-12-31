import { academyMetadata } from '@/utilities/academyMetadata'
import { AcademyTeam } from '@/components/academy-details'

export const metadata = academyMetadata(
  '/coaches',
  'Meet Our Chess Coaches',
  'Meet the coaches at Chanakkya Chess Academy, including FIDE Master Ananchaperumal Pavanasam. Explore their qualifications and teaching experience.',
)

export default function Page() {
  return (
    <main className="pt-24">
      <AcademyTeam />
    </main>
  )
}
