"use client"

import { HydratedFields } from "./hydrated-fields"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Eye, EyeOff, Loader2, AlertCircle, User, Mail, Lock, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { parsePayloadError } from "@/utilities/parsePayloadError"
import { cn } from "@/lib/utils"

export function RegisterForm() {
    const searchParams = useSearchParams()
    const redirect = searchParams.get("redirect")

    const [generalError, setGeneralError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    // Form inputs state to enable instant field clearing on change
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    })

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        // Clear field error as user types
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
        if (isLoading) return
        setGeneralError(null)

        const clientErrors: Record<string, string> = {}
        const nameTrimmed = formData.name.trim()
        const emailTrimmed = formData.email.trim()

        // 1. Client-side intuitive validation
        if (!nameTrimmed) {
            clientErrors.name = "Please enter your full name."
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailTrimmed) {
            clientErrors.email = "Email address is required."
        } else if (!emailRegex.test(emailTrimmed)) {
            clientErrors.email = "Please enter a valid email address (e.g. student@example.com)."
        }

        if (!formData.password) {
            clientErrors.password = "Please enter a password."
        } else if (formData.password.length < 6) {
            clientErrors.password = "Password must be at least 6 characters long."
        }

        if (!formData.confirmPassword) {
            clientErrors.confirmPassword = "Please confirm your password."
        } else if (formData.password !== formData.confirmPassword) {
            clientErrors.confirmPassword = "Passwords do not match. Please ensure both match."
        }

        if (Object.keys(clientErrors).length > 0) {
            setFieldErrors(clientErrors)
            document.getElementById(Object.keys(clientErrors)[0])?.focus()
            return
        }

        setIsLoading(true)

        try {
            const res = await fetch("/api/users", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: nameTrimmed,
                    email: emailTrimmed,
                    password: formData.password,
                }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok) {
                const { generalMessage, fieldErrors: parsedFields } = parsePayloadError(
                    data,
                    "Unable to create account. Please verify your details."
                )

                // When email is already registered, display the error ONCE directly on the email field
                if (
                    res.status === 409 ||
                    generalMessage.toLowerCase().includes('already registered') ||
                    generalMessage.toLowerCase().includes('already exists') ||
                    generalMessage.toLowerCase().includes('in use') ||
                    generalMessage.toLowerCase().includes('unique')
                ) {
                    const duplicateMsg = "This email address is already registered. Please sign in or use another email."
                    parsedFields.email = duplicateMsg
                    setGeneralError(null)
                } else if (parsedFields.email) {
                    setGeneralError(null)
                } else {
                    setGeneralError(generalMessage)
                }

                setFieldErrors(parsedFields)
                if (parsedFields.email) document.getElementById("email")?.focus()
                return
            }

            window.location.assign("/login?success=true" + (redirect ? `&redirect=${encodeURIComponent(redirect)}` : ""))
        } catch {
            setGeneralError(
                "We couldn’t confirm your registration. Check your connection and try again. If you already registered, sign in below."
            )
        } finally {
            setIsLoading(false)
        }
    }

    const passwordsMatch = formData.password && formData.confirmPassword && formData.password === formData.confirmPassword

    return (
        <Card className="w-full max-w-md mx-auto relative overflow-hidden bg-card/95 backdrop-blur-2xl border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-2xl rounded-3xl">
            {/* Top decorative gradient bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-primary/30 via-primary to-primary/30" />

            <CardHeader className="text-center pb-5 pt-7 px-6 sm:px-8">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3 shadow-inner">
                    <Sparkles className="w-6 h-6 fill-primary/20" />
                </div>
                <CardTitle className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-foreground">
                    Create an Account
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground mt-1">
                    {redirect?.startsWith('/tournaments/') ? 'Create your student account, then sign in to join the tournament.' : 'Join classes, play academy tournaments and track your results.'}
                </CardDescription>
            </CardHeader>

            <form method="post" onSubmit={onSubmit} noValidate>
                <HydratedFields>
                <CardContent className="space-y-4 px-6 sm:px-8">
                    {generalError && !fieldErrors.email && (
                        <div role="alert" className="flex items-start gap-2.5 bg-destructive/10 border border-destructive/30 text-destructive text-xs sm:text-sm font-medium p-3.5 rounded-2xl animate-in fade-in-50 duration-200">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{generalError}</span>
                        </div>
                    )}

                    {/* Full Name */}
                    <div className="space-y-1.5">
                        <label htmlFor="name" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Full Name</span>
                        </label>
                        <div className="relative">
                            <Input
                                id="name"
                                aria-invalid={Boolean(fieldErrors.name)}
                                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                                name="name"
                                placeholder="Grandmaster Student"
                                autoComplete="name"
                                value={formData.name}
                                onChange={(e) => handleInputChange("name", e.target.value)}
                                className={cn(
                                    "h-11 rounded-xl bg-background/60 border-border/80 focus:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-all",
                                    fieldErrors.name && "border-destructive focus-visible:ring-destructive"
                                )}
                                required
                            />
                        </div>
                        {fieldErrors.name && (
                            <p id="name-error" role="alert" className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{fieldErrors.name}</span>
                            </p>
                        )}
                    </div>

                    {/* Email Address */}
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Email Address</span>
                        </label>
                        <div className="relative">
                            <Input
                                id="email"
                                aria-invalid={Boolean(fieldErrors.email)}
                                aria-describedby={fieldErrors.email ? "email-error" : undefined}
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
                            <p id="email-error" role="alert" className="text-xs text-destructive mt-1 flex items-start gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span className="leading-snug">
                                    {fieldErrors.email}
                                    {fieldErrors.email.includes("already registered") && (
                                        <Link href="/login" className="font-bold underline text-primary hover:text-primary/90 ml-1.5 inline-flex items-center">
                                            Sign in instead &rarr;
                                        </Link>
                                    )}
                                </span>
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                        <label htmlFor="password" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Password</span>
                        </label>
                        <div className="relative">
                            <Input
                                id="password"
                                aria-invalid={Boolean(fieldErrors.password)}
                                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="At least 6 characters"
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
                                className="absolute right-0 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-3.5 rounded-md"
                                title={showPassword ? "Hide password" : "Show password"}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {fieldErrors.password && (
                            <p id="password-error" role="alert" className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{fieldErrors.password}</span>
                            </p>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label htmlFor="confirmPassword" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>Confirm Password</span>
                            </label>
                            {passwordsMatch && (
                                <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium animate-in fade-in-50">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Match
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <Input
                                id="confirmPassword"
                                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                                aria-describedby={fieldErrors.confirmPassword ? "confirmPassword-error" : undefined}
                                name="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="Re-enter password"
                                value={formData.confirmPassword}
                                onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                                className={cn(
                                    "h-11 rounded-xl bg-background/60 border-border/80 focus:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-all",
                                    fieldErrors.confirmPassword && "border-destructive focus-visible:ring-destructive"
                                )}
                                required
                            />
                        </div>
                        {fieldErrors.confirmPassword && (
                            <p id="confirmPassword-error" role="alert" className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium animate-in fade-in-50 duration-150">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{fieldErrors.confirmPassword}</span>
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
                                Creating Account...
                            </>
                        ) : (
                            "Join Academy Now"
                        )}
                    </Button>

                    <div className="text-xs text-center text-muted-foreground">
                        Already have an account?{" "}
                        <Link
                            href={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}
                            className="text-primary font-bold hover:underline transition-colors ml-1"
                        >
                            Sign In
                        </Link>
                    </div>

                    <p className="pt-3 border-t border-border/60 w-full text-center text-xs text-muted-foreground">
                        Your academy will assign your batch after registration.
                    </p>
                </CardFooter>
                </HydratedFields>
            </form>
        </Card>
    )
}


