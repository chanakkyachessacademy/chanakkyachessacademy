"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Cpu,
    Puzzle,
    Swords,
    BookOpen,
    Video,
    BarChart3,
    ArrowRight,
    Sparkles
} from "lucide-react";

interface FeatureCard {
    title: string;
    tagline: string;
    description: string;
    image: string;
    icon: any;
    link: string;
    actionText: string;
    badge: string;
}

const features: FeatureCard[] = [
    {
        title: "Stockfish 17 Engine Analysis",
        tagline: "Grandmaster-Grade AI",
        description: "Analyze every game with the latest Stockfish 17.1 engine. Instant blunder detection, deep evaluation graph, and best-move alternative variations.",
        image: "/images/chess-tactics.webp",
        icon: Cpu,
        link: "/games",
        actionText: "Analyze Games",
        badge: "AI Powered",
    },
    {
        title: "Daily Tactical Puzzle Arena",
        tagline: "Sharpen Calculation",
        description: "Curated tactical puzzles calibrated to your rating. Master forks, pins, skewers, and intricate sacrifices with instant solution explanations.",
        image: "/images/chess-mastery.webp",
        icon: Puzzle,
        link: "/puzzles",
        actionText: "Solve Today's Puzzle",
        badge: "Daily Practice",
    },
    {
        title: "Live Online Playrooms",
        tagline: "Real-Time Competition",
        description: "Challenge academy peers, friends, or intelligent AI bots in custom-timed Blitz, Rapid, or Classical matches with live move clocking.",
        image: "/images/demo/tourney-academy-open.webp",
        icon: Swords,
        link: "/play",
        actionText: "Play Now",
        badge: "Multiplayer",
    },
    {
        title: "Master Games Archive",
        tagline: "Learn from the Legends",
        description: "Explore annotated PGN games from Kasparov, Fischer, Carlsen, and Indian Grandmasters with interactive move-by-move walkthroughs.",
        image: "/images/chess-grandmaster.webp",
        icon: BookOpen,
        link: "/games",
        actionText: "Explore Archive",
        badge: "Study Vault",
    },
    {
        title: "Video Masterclasses",
        tagline: "Curated Video Library",
        description: "HD video lessons covering opening repertoires, middle-game pawn structures, and endgame technique delivered by certified chess coaches.",
        image: "/images/chess-coaching-session.webp",
        icon: Video,
        link: "/video-classes",
        actionText: "Watch Lessons",
        badge: "On Demand",
    },
    {
        title: "Student Analytics & Attendance",
        tagline: "Track Your Evolution",
        description: "Comprehensive progress reporting for students and parents. Monitor attendance, puzzle streaks, rating trajectory, and coach evaluations.",
        image: "/images/demo/ach-fide-rating.webp",
        icon: BarChart3,
        link: "/dashboard",
        actionText: "View Dashboard",
        badge: "Progress Tracking",
    },
];

export function PlatformFeaturesSection() {
    return (
        <section id="platform-features" className="py-24 bg-background relative overflow-hidden">
            {/* Ambient Lighting */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-primary/10 rounded-full blur-[140px] pointer-events-none -z-10" />

            <div className="container px-4 md:px-6 relative z-10">
                {/* Header */}
                <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
                    <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5 backdrop-blur-sm">
                        <Sparkles className="w-3.5 h-3.5" />
                        Next-Gen Chess Technology
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        A Complete <span className="text-gradient-brand">Chess Ecosystem</span>
                    </h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        We merge classical grandmaster wisdom with state-of-the-art interactive digital tools to give our students an undeniable competitive edge.
                    </p>
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {features.map((feature, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.1 }}
                            className="group h-full"
                        >
                            <div className="h-full rounded-2xl bg-card/90 dark:bg-card/60 backdrop-blur-md border border-border/80 dark:border-border/60 hover:border-primary/50 transition-all duration-300 shadow-xs hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1.5 flex flex-col overflow-hidden">
                                {/* Card Image with Overlay - Fast WebP */}
                                <div className="relative h-48 w-full overflow-hidden">
                                    <Image
                                        src={feature.image}
                                        alt={feature.title}
                                        fill
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        loading="lazy"
                                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />

                                    {/* Badge */}
                                    <div className="absolute top-3 right-3">
                                        <Badge className="bg-background/90 backdrop-blur-md text-foreground border border-border/80 dark:border-white/10 text-xs px-2.5 py-1 shadow-xs">
                                            {feature.badge}
                                        </Badge>
                                    </div>

                                    {/* Icon Floating */}
                                    <div className="absolute bottom-3 left-4 p-2.5 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                                        <feature.icon className="w-5 h-5" />
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-6 flex flex-col flex-grow">
                                    <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">
                                        {feature.tagline}
                                    </p>
                                    <h3 className="text-xl font-bold font-heading text-foreground mb-2 group-hover:text-primary transition-colors">
                                        {feature.title}
                                    </h3>
                                    <p className="text-muted-foreground text-sm leading-relaxed mb-6 flex-grow">
                                        {feature.description}
                                    </p>

                                    <Button asChild variant="outline" size="sm" className="w-full justify-between border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                                        <Link href={feature.link}>
                                            <span>{feature.actionText}</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
