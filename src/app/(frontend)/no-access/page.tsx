import { PortalSignOut } from '@/components/auth/portal-sign-out'

export const metadata = { title: 'Dashboard access', robots: { index: false, follow: false } }

export default function NoAccessPage() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 pb-20 pt-28">
      <h1 className="text-2xl font-bold">Dashboard access unavailable</h1>
      <p>Contact the academy to set up access for your account.</p>
      <PortalSignOut />
    </main>
  )
}
