"use client"

import { HydratedFields } from "./hydrated-fields"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, Mail, Lock, Sparkles, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { parsePayloadError } from "@/utilities/parsePayloadError"
import { cn } from "@/lib/utils"

export function LoginForm({ coachPanel = false }: { coachPanel?: boolean }) {
    const searchParams = useSearchParams()
    const success = searchParams.get("success")

    const [showSuccessBanner, setShowSuccessBanner] = useState(Boolean(success))
    const [generalError, setGeneralError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    })

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        if (showSuccessBanner) {
            setShowSuccessBanner(false)
        }
        if (fieldErrors[field]) {
            setFieldErrors((prev) => {
                const updated = { ...prev }
                delete updated[field]
                return updated
            })
        }
        if (generalError) {
            setGeneralError(null)
        }
    }

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setShowSuccessBanner(false)
        setGeneralError(null)

        const clientErrors: Record<string, string> = {}
        const emailTrimmed = formData.email.trim()

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailTrimmed) {
            clientErrors.email = "Email address is required."
        } else if (!emailRegex.test(emailTrimmed)) {
            clientErrors.email = "Please enter a valid email address (e.g. student@example.com)."
        }

        if (!formData.password) {
            clientErrors.password = "Password is required."
        }

        if (Object.keys(clientErrors).length > 0) {
            setFieldErrors(clientErrors)
            return
        }

        setIsLoading(true)

        try {
            const res = await fetch("/api/users/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: emailTrimmed,
                    password: formData.password,
                }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok) {
                const { generalMessage, fieldErrors: parsedFields } = parsePayloadError(
                    data,
                    "Invalid email or password. Please try again."
                )
                setGeneralError(generalMessage)
                setFieldErrors(parsedFields)
                return
            }

            if (data.user?.id && 'BroadcastChannel' in window) {
                const channel = new BroadcastChannel('academy-device-session')
                channel.postMessage({ type: 'sign-in', owner: String(data.user.id) })
                channel.close()
            }

            const next = searchParams.get("redirect") || (coachPanel ? "/coach" : "")
            window.location.replace(`/login/continue?redirect=${encodeURIComponent(next)}`)
        } catch (err) {
            setGeneralError(
                err instanceof Error ? err.message : "Network error. Please check your internet connection."
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="w-full max-w-md mx-auto space-y-4">
        <Card className="w-full relative overflow-hidden bg-card/95 backdrop-blur-2xl border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-2xl rounded-3xl">
            {/* Top decorative gradient bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-primary/30 via-primary to-primary/30" />

            <CardHeader className="text-center pb-5 pt-7 px-6 sm:px-8">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3 shadow-inner">
                    <Sparkles className="w-6 h-6 fill-primary/20" />
                </div>
                <CardTitle className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-foreground">
                    {coachPanel ? "Coach Panel" : "Welcome Back"}
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground mt-1">
                    {coachPanel ? "Sign in with your academy staff account" : "Sign in to continue your chess training & streak"}
                </CardDescription>
            </CardHeader>

            <form method="post" onSubmit={onSubmit} noValidate>
                <HydratedFields>
                <CardContent className="space-y-4 px-6 sm:px-8">
                    {showSuccessBanner && !generalError && (
                        <div className="flex items-center gap-2.5 bg-success/15 border border-success/30 text-success text-xs sm:text-sm font-medium p-3.5 rounded-2xl animate-in fade-in-50 duration-200">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Registration successful! Sign in to continue to your student account.</span>
                        </div>
                    )}
                    {generalError && (
                        <div role="alert" className="flex items-start gap-2.5 bg-destructive/10 border border-destructive/30 text-destructive text-xs sm:text-sm font-medium p-3.5 rounded-2xl animate-in fade-in-50 duration-200">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{generalError}</span>
                        </div>
                    )}

                    {/* Email */}
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Email Address</span>
                        </label>
                        <div className="relative">
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="student@example.com"
                                autoComplete="email"
                                value={formData.email}
                                onChange={(e) => handleInputChange("email", e.target.value)}
                                className={cn(
                                    "h-11 rounded-xl bg-background/60 border-border/80 focus:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-all",
                                    fieldErrors.email && "border-destructive focus-visible:ring-destructive bg-destructive/5"
                                )}
                                required
                            />
                        </div>
                        {fieldErrors.email && (
                            <p className="text-xs text-destructive mt-1 flex items-start gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span className="leading-snug">{fieldErrors.email}</span>
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label htmlFor="password" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>Password</span>
                            </label>
                        </div>
                        <div className="relative">
                            <Input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={(e) => handleInputChange("password", e.target.value)}
                                className={cn(
                                    "h-11 pr-10 rounded-xl bg-background/60 border-border/80 focus:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-all",
                                    fieldErrors.password && "border-destructive focus-visible:ring-destructive"
                                )}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md"
                                title={showPassword ? "Hide password" : "Show password"}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {fieldErrors.password && (
                            <p className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{fieldErrors.password}</span>
                            </p>
                        )}
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col space-y-4 pt-4 px-6 sm:px-8 pb-7">
                    <Button
                        type="submit"
                        className="w-full h-12 rounded-xl text-sm font-bold shadow-lg brand-glow hover:brightness-105 active:scale-[0.99] transition-all"
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Signing In...
                            </>
                        ) : (
                            "Sign In to Account"
                        )}
                    </Button>

                    {!coachPanel && <div className="text-xs text-center text-muted-foreground">
                        Don&apos;t have an account yet?{" "}
                        <Link
                            href={searchParams.get("redirect") ? `/register?redirect=${encodeURIComponent(searchParams.get("redirect")!)}` : "/register"}
                            className="text-primary font-bold hover:underline transition-colors ml-1"
                        >
                            Join Academy
                        </Link>
                    </div>}

                    {!coachPanel && <div className="pt-2 border-t border-border/60 w-full flex items-center justify-center gap-3 text-[11px] text-muted-foreground/80">
                        <span className="flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-500" /> Secure SSL
                        </span>
                        <span>•</span>
                        <span>FIDE Academy</span>
                        <span>•</span>
                        <span>Instant Access</span>
                    </div>}
                </CardFooter>
                </HydratedFields>
            </form>
        </Card>
        </div>
    )
}
