import { academyMetadata } from '@/utilities/academyMetadata'
import { CoachingFees } from '@/components/academy-details'

export const metadata = academyMetadata(
  '/plans',
  'Chess Class Fees & Coaching Plans',
  'Compare monthly fees for in-person and online chess coaching, see class frequency and contact the team about private lessons.',
)

export default function Page(){return <main className="pt-24"><CoachingFees /></main>}
