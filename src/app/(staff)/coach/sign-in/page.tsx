import { signInDestination } from '@/lib/portal'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { LoginForm } from '@/components/auth/login-form'
import { getCurrentUser } from '@/lib/auth'

export const metadata = { title: 'Sign in' }

export default async function CoachSignInPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const user = await getCurrentUser()
  if (user) redirect(signInDestination(user, (await searchParams).redirect ?? '/coach'))

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/25 px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <Suspense fallback={<p className="text-center text-muted-foreground">Loading sign-in…</p>}>
          <LoginForm coachPanel />
        </Suspense>
        <Link href="/" className="block text-center text-sm text-muted-foreground hover:text-foreground">
          Back to Academy Site
        </Link>
      </div>
    </main>
  )
}
