"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Trophy, Users, ShieldCheck, Sparkles, Play, Award } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import Link from "next/link";
import { academyConfig } from "@/config/academy.config";

export function HeroSection() {
    const heroStats = [
        { icon: Users, label: "Students Mentored", value: academyConfig.coach.studentsCount.split(' ')[0] || "1,000+" },
        { icon: Trophy, label: "Tournament Wins", value: academyConfig.stats.tournamentWins },
        { icon: ShieldCheck, label: "FIDE Rated Players", value: academyConfig.stats.fideRatedPlayers || "50+" },
        { icon: Star, label: `${academyConfig.rating.platform}`, value: `${academyConfig.rating.score} ★` },
    ];

    return (
        <section id="home" className="relative min-h-[92vh] flex flex-col justify-center overflow-hidden pt-24 pb-16">
            {/* Background with cinematic multi-layer overlay - optimized WebP with priority */}
            <div className="absolute inset-0 z-0">
                <Image
                    src="/images/chess-tactics.webp"
                    alt="Grandmaster Chess Board"
                    fill
                    sizes="100vw"
                    fetchPriority="high"
                    loading="eager"
                    className="object-cover object-center opacity-25 dark:opacity-30 scale-105 transition-transform duration-1000"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-background/90 via-background/80 to-background dark:from-background/95 dark:via-background/85 dark:to-background z-10" />

                {/* Chessboard subtle watermark grid effect */}
                <div
                    className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none z-10 text-foreground"
                    style={{
                        backgroundImage: "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
                        backgroundSize: "60px 60px"
                    }}
                />
            </div>

            {/* Glowing Brand Cones */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[400px] bg-primary/20 rounded-full blur-[130px] pointer-events-none z-10" />
            <div className="absolute top-1/2 right-10 w-[300px] h-[300px] bg-primary/10 rounded-full blur-[100px] pointer-events-none z-10 hidden lg:block" />

            {/* 3D Floating Chess Pieces on Left & Right with Framer Motion Physics - Theme Harmonized */}
            {/* 3D Knight (Left) */}
            <div className="absolute top-1/3 -left-6 lg:left-8 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <motion.div
                    animate={{
                        y: [0, -18, 0],
                        rotate: [0, 5, 0],
                    }}
                    transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                    className="relative w-36 h-36 lg:w-48 lg:h-48 theme-piece-filter"
                >
                    <Image
                        src="/images/3d/3d-knight.webp"
                        alt="3D Theme Knight"
                        fill
                        loading="eager"
                        sizes="(max-width: 1024px) 144px, 192px"
                        className="object-contain dark:brightness-100 brightness-95 contrast-105"
                    />
                </motion.div>
            </div>

            {/* 3D Sovereign King (Right) - Safely Clears Top Navbar */}
            <div className="absolute top-[34%] -right-6 lg:right-10 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <motion.div
                    animate={{
                        y: [0, 20, 0],
                        rotate: [0, -4, 0],
                    }}
                    transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                    className="relative w-40 h-40 lg:w-56 lg:h-56 theme-piece-filter"
                >
                    <Image
                        src="/images/3d/3d-king.webp"
                        alt="3D Theme King"
                        fill
                        loading="eager"
                        sizes="(max-width: 1024px) 160px, 224px"
                        className="object-contain dark:brightness-100 brightness-95 contrast-105"
                    />
                </motion.div>
            </div>

            {/* 3D Floating Queen (Upper Right - Positioned Safely Below Laptop Navbar) */}
            <div className="absolute top-28 right-[14%] z-10 pointer-events-none hidden xl:block opacity-75">
                <motion.div
                    animate={{
                        y: [0, -14, 0],
                        rotate: [0, 6, 0]
                    }}
                    transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                    className="relative w-28 h-28 theme-piece-filter"
                >
                    <Image
                        src="/images/3d/3d-queen.webp"
                        alt="3D Theme Queen"
                        fill
                        loading="eager"
                        sizes="112px"
                        className="object-contain dark:brightness-100 brightness-95 contrast-105"
                    />
                </motion.div>
            </div>

            {/* 3D Floating Rook (Bottom Left subtle) */}
            <div className="absolute bottom-28 left-16 z-10 pointer-events-none hidden xl:block opacity-75">
                <motion.div
                    animate={{
                        y: [0, 16, 0],
                        rotate: [0, -5, 0]
                    }}
                    transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                    className="relative w-28 h-28 theme-piece-filter"
                >
                    <Image
                        src="/images/3d/3d-rook.webp"
                        alt="3D Theme Rook"
                        fill
                        loading="eager"
                        sizes="112px"
                        className="object-contain dark:brightness-100 brightness-95 contrast-105"
                    />
                </motion.div>
            </div>

            {/* Content Container */}
            <div className="container relative z-20 px-4 md:px-6 mx-auto flex flex-col items-center text-center">
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="space-y-6 max-w-4xl"
                >
                    {/* Top Trust Badge */}
                    <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 backdrop-blur-md border border-primary/25 shadow-xs">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs md:text-sm font-medium text-primary flex items-center gap-2">
                            <span className="flex items-center gap-1 font-bold">
                                <Star className="w-3.5 h-3.5 fill-primary text-primary" />
                                {academyConfig.rating.score} Rating
                            </span>
                            <span className="text-muted-foreground">•</span>
                            <span>{academyConfig.rating.reviews}+ Verified Reviews</span>
                            <span className="text-muted-foreground hidden sm:inline">•</span>
                            <span className="hidden sm:inline">{academyConfig.contact.city}&apos;s Premier Chess Academy</span>
                        </span>
                    </div>

                    {/* Main Headline */}
                    <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-heading font-extrabold tracking-tight text-foreground leading-[1.15]">
                        Forge Your Mind into a{" "}
                        <span className="text-gradient-brand">Grandmaster Weapon</span>
                        <br />
                        <span className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold opacity-95">
                            at {academyConfig.name}
                        </span>
                    </h1>

                    {/* Description */}
                    <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                        Master tactical calculation, opening strategy, and endgame precision under the direct guidance of {academyConfig.coach.title} <strong>{academyConfig.coach.name}</strong>. Certified FIDE training for ambitious young minds and tournament contenders.
                    </p>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                        <Button asChild size="lg" className="brand-glow text-base sm:text-lg px-8 py-6 rounded-full w-full sm:w-auto font-semibold group shadow-xl">
                            <Link href="/dashboard/book-session">
                                Book private coaching
                                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
                            </Link>
                        </Button>
                        <Button asChild size="lg" variant="outline" className="border-primary/40 hover:bg-primary/10 text-base sm:text-lg px-8 py-6 rounded-full w-full sm:w-auto backdrop-blur-md">
                            <Link href="/courses">
                                Explore Courses
                            </Link>
                        </Button>
                        <Button asChild size="lg" variant="ghost" className="text-base sm:text-lg px-6 py-6 rounded-full w-full sm:w-auto hover:bg-primary/5 text-muted-foreground hover:text-foreground">
                            <Link href="/play" className="flex items-center gap-2">
                                <Play className="w-4 h-4 text-primary fill-primary" />
                                <span>Try Online Arena</span>
                            </Link>
                        </Button>
                    </div>
                </motion.div>

                {/* Integrated Dynamic Metric Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="w-full max-w-4xl mt-14 pt-8 border-t border-border/60"
                >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                        {heroStats.map((stat, idx) => (
                            <div
                                key={idx}
                                className="flex flex-col items-center text-center p-4 rounded-2xl bg-card/75 dark:bg-card/40 backdrop-blur-md border border-border/80 dark:border-border/40 hover:border-primary/50 shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1 group"
                            >
                                <div className="p-2.5 rounded-xl bg-primary/10 text-primary mb-2.5 group-hover:scale-110 transition-transform">
                                    <stat.icon className="w-5 h-5 text-primary" />
                                </div>
                                <span className="text-2xl md:text-3xl font-extrabold font-heading text-foreground">
                                    {stat.value}
                                </span>
                                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider mt-1">
                                    {stat.label}
                                </span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
