"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Users, Trophy, Star, ArrowRight, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { academyConfig } from "@/config/academy.config";

export function AboutSection() {
    const stats = [
        { icon: Users, label: "Active Students", value: academyConfig.stats.activeStudents },
        { icon: Star, label: `${academyConfig.rating.platform}`, value: `${academyConfig.rating.score} ★` },
        { icon: Trophy, label: "Tournament Wins", value: academyConfig.stats.tournamentWins },
    ];

    return (
        <section id="about" className="py-24 relative overflow-hidden bg-secondary/5">
            <div className="container px-4 md:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                    {/* Visual Layered Column */}
                    <motion.div
                        initial={{ opacity: 0, x: -40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="relative"
                    >
                        {/* Primary Image - Fast WebP */}
                        <div className="relative h-[440px] md:h-[500px] w-full rounded-3xl overflow-hidden shadow-2xl border border-border/80">
                            <Image
                                src="/images/chess-coaching-session.webp"
                                alt="Intense chess training and mentorship"
                                fill
                                sizes="(max-width: 1024px) 100vw, 550px"
                                loading="lazy"
                                className="object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />

                            {/* Inner Badge */}
                            <div className="absolute top-4 left-4">
                                <Badge className="bg-background/85 backdrop-blur-md text-foreground border border-border/80 dark:border-white/10 text-xs px-3 py-1 font-semibold shadow-xs">
                                    {academyConfig.contact.city} Campus &amp; Global Online
                                </Badge>
                            </div>
                        </div>

                        {/* Floating Secondary Mini Image Card */}
                        <div className="absolute -bottom-8 -right-4 sm:-right-8 w-56 sm:w-64 rounded-2xl overflow-hidden shadow-2xl border-2 border-primary/40 bg-card p-1.5 hidden sm:block">
                            <div className="relative h-32 w-full rounded-xl overflow-hidden">
                                <Image
                                    src="/images/chess-kids.webp"
                                    alt="Young chess champion student"
                                    fill
                                    sizes="250px"
                                    loading="lazy"
                                    className="object-cover"
                                />
                            </div>
                            <div className="p-3">
                                <div className="flex items-center gap-2">
                                        <div className="relative w-8 h-8 drop-shadow-md shrink-0">
                                            <Image
                                                src="/images/3d/3d-trophy.webp"
                                                alt="3D Trophy"
                                                fill
                                                sizes="32px"
                                                className="object-contain"
                                            />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-foreground">Future Champions</p>
                                            <p className="text-[11px] text-muted-foreground">Cultivated with care</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                    </motion.div>

                    {/* Content Column */}
                    <motion.div
                        initial={{ opacity: 0, x: 40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="space-y-8"
                    >
                        <div className="space-y-3">
                            <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5">
                                <HeartHandshake className="w-3.5 h-3.5" />
                                Dedicated To Excellence
                            </Badge>
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-foreground">
                                {academyConfig.about.heading}
                            </h2>
                            <p className="text-muted-foreground text-base sm:text-lg leading-relaxed pt-2">
                                {academyConfig.about.description}
                            </p>
                        </div>

                        {/* Highlights Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {academyConfig.about.highlights.map((item, index) => (
                                <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-card/50 border border-border/50">
                                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                        <CheckCircle2 className="w-4 h-4 text-primary" />
                                    </div>
                                    <span className="text-sm font-medium text-foreground">{item}</span>
                                </div>
                            ))}
                        </div>

                        {/* Stats Row */}
                        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border/60">
                            {stats.map((stat, index) => (
                                <div key={index} className="text-center">
                                    <div className="flex justify-center mb-1.5">
                                        <stat.icon className="w-5 h-5 text-primary" />
                                    </div>
                                    <h3 className="text-2xl font-bold font-heading text-foreground">{stat.value}</h3>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
                            <Button asChild size="lg" className="brand-glow px-7 py-6 rounded-full w-full sm:w-auto font-semibold">
                                <Link href="/book-session">
                                    Meet the Coach &amp; Book Trial
                                    <ArrowRight className="ml-2 w-4 h-4" />
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="border-border/80 px-7 py-6 rounded-full w-full sm:w-auto">
                                <Link href="/#roadmap">
                                    View Syllabus Roadmap
                                </Link>
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
