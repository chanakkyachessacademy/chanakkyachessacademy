import { academyMetadata } from '@/utilities/academyMetadata'
import { Branches } from '@/components/academy-details'

export const metadata = academyMetadata(
  '/branches',
  'Chess Coaching Locations in Tamil Nadu',
  'Find classes in Neyveli Township, Neyveli Arch Gate and Vadalur, or join online from Chidambaram and beyond.',
)

export default function Page() {
  return (
    <main className="pt-24">
      <Branches />
    </main>
  )
}
