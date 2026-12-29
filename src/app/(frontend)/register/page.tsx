import { signInDestination } from "@/lib/portal"
import { RegisterForm } from "@/components/auth/register-form"
import { Suspense } from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
    // Check if user is already logged in
    const user = await getCurrentUser()

    if (user) redirect(signInDestination(user, (await searchParams).redirect))

    return (
        <div className="relative min-h-screen flex flex-col items-center justify-start px-4 pt-28 sm:pt-32 md:pt-36 pb-20 overflow-hidden">
            {/* Ambient Background Glows */}
            <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl opacity-70" />
            <div className="pointer-events-none absolute bottom-10 right-1/3 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl opacity-50" />

            <div className="relative z-10 w-full max-w-md flex flex-col items-center">
                <Suspense fallback={<div className="h-96 w-full rounded-3xl bg-card/60 animate-pulse border border-border/60" />}>
                    <RegisterForm />
                </Suspense>
            </div>
        </div>
    )
}
