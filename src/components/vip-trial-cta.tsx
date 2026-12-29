"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle2, PhoneCall, Sparkles } from "lucide-react";
import { academyConfig } from "@/config/academy.config";

export function VipTrialCtaSection() {
    return (
        <section className="py-20 relative overflow-hidden">
            <div className="container px-4 md:px-6 relative z-10">
                <div className="relative rounded-3xl overflow-hidden border border-primary/30 dark:border-primary/40 bg-card shadow-xl dark:shadow-2xl">
                    {/* Background Chess Image - Fast WebP */}
                    <div className="absolute inset-0 z-0">
                        <Image
                            src="/images/chess-arena.webp"
                            alt="Grandmaster Chess Board"
                            fill
                            sizes="100vw"
                            loading="lazy"
                            className="object-cover opacity-15 dark:opacity-25"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-card via-card/95 to-card/85 dark:from-background dark:via-background/95 dark:to-background/80" />
                    </div>

                    {/* Ambient Glow */}
                    <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

                    {/* 3D Gold King on Right Side of Banner */}
                    <div className="absolute -right-6 md:right-10 top-1/2 -translate-y-1/2 z-10 pointer-events-none hidden md:block">
                        <motion.div
                            animate={{
                                y: [0, -12, 0],
                                rotate: [0, 4, 0]
                            }}
                            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                            className="relative w-48 h-48 lg:w-64 lg:h-64 drop-shadow-[0_20px_35px_rgba(245,158,11,0.35)]"
                        >
                            <Image
                                src="/images/3d/3d-king.webp"
                                alt="3D Sovereign King"
                                fill
                                sizes="(max-width: 1024px) 192px, 256px"
                                className="object-contain"
                            />
                        </motion.div>
                    </div>

                    <div className="relative z-10 p-8 md:p-14 lg:p-16 max-w-4xl">
                        <Badge className="bg-primary/20 text-primary border-primary/40 text-xs px-3.5 py-1 mb-6 inline-flex items-center gap-1.5 font-semibold">
                            <Sparkles className="w-3.5 h-3.5" />
                            Complimentary Skill Assessment
                        </Badge>

                        <h2 className="text-3xl md:text-5xl lg:text-6xl font-heading font-bold text-foreground tracking-tight leading-tight mb-6">
                            Every Grandmaster Was Once a Beginner.{" "}
                            <span className="text-gradient-brand">Make Your Move.</span>
                        </h2>

                        <p className="text-muted-foreground text-base md:text-xl leading-relaxed mb-8 max-w-2xl">
                            Book a free 30-minute diagnostic session with {academyConfig.coach.name}. Receive a personalized rating assessment and structured roadmap for your child&apos;s chess journey.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                            <div className="flex items-center gap-2.5 text-sm text-foreground/90 font-medium">
                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                                <span>Free 1-on-1 Evaluation</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-sm text-foreground/90 font-medium">
                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                                <span>Custom Rating Roadmap</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-sm text-foreground/90 font-medium">
                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                                <span>Zero Obligation or Fee</span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <Button asChild size="lg" className="brand-glow text-lg px-8 py-6 rounded-full w-full sm:w-auto font-semibold">
                                <Link href="/book-session">
                                    Book Free Assessment Session
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="border-border/80 hover:bg-secondary/40 text-lg px-8 py-6 rounded-full w-full sm:w-auto">
                                <a href={`https://wa.me/${academyConfig.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center">
                                    <PhoneCall className="mr-2 w-5 h-5 text-emerald-500" />
                                    Instant WhatsApp Chat
                                </a>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
