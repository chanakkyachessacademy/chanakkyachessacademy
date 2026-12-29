"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PayloadImage } from "./payload-image";
import { Award } from "lucide-react";

interface Achievement {
    id: string;
    title: string;
    studentName: string;
    image: any;
    description: string;
    date: string;
}

const demoAchievements: Achievement[] = [
    {
        id: "demo-1",
        image: { url: "/images/about-chess.webp" },
        title: "State Championship 2024",
        studentName: "Arjun Kumar",
        description: "State Championship 2024",
        date: new Date().toISOString(),
    },
    {
        id: "demo-2",
        image: { url: "/images/hero-chess.webp" },
        title: "National Junior League",
        studentName: "Priya Sharma",
        description: "National Junior League",
        date: new Date().toISOString(),
    },
    {
        id: "demo-3",
        image: { url: "/images/chess-coaching.webp" },
        title: "FIDE Rated Tournament",
        studentName: "Rahul Verma",
        description: "FIDE Rated Tournament",
        date: new Date().toISOString(),
    },
    {
        id: "demo-4",
        image: { url: "/images/about-chess.webp" },
        title: "District Gold Medal",
        studentName: "Sneha Gupta",
        description: "District Gold Medal",
        date: new Date().toISOString(),
    },
    {
        id: "demo-5",
        image: { url: "/images/hero-chess.webp" },
        title: "Inter-School Trophy",
        studentName: "Vikram Singh",
        description: "Inter-School Trophy",
        date: new Date().toISOString(),
    },
];

export function AchievementsScroller() {
    const [achievements, setAchievements] = useState<Achievement[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAchievements = async () => {
            try {
                const response = await fetch(
                    '/api/achievements?limit=12&sort=-createdAt'
                );
                const data = await response.json();
                if (data.docs && data.docs.length > 0) {
                    setAchievements(data.docs);
                } else {
                    setAchievements(demoAchievements);
                }
            } catch (error) {
                console.error("Failed to fetch achievements:", error);
                setAchievements(demoAchievements);
            } finally {
                setLoading(false);
            }
        };

        fetchAchievements();
    }, []);

    // High-fidelity ribbon skeleton while loading
    if (loading) {
        return (
            <section className="py-20 bg-muted/20 border-y border-border/40 overflow-hidden">
                <div className="container px-4 md:px-6 mb-10 mx-auto">
                    <div className="flex flex-col items-center justify-center space-y-3 text-center">
                        <Skeleton className="h-10 w-64 max-w-sm rounded-xl" />
                        <Skeleton className="h-4 w-96 max-w-md rounded-md" />
                    </div>
                </div>
                <div className="flex gap-6 overflow-hidden px-6 justify-center">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="relative h-64 w-80 shrink-0 rounded-2xl border border-border/70 bg-card/70 overflow-hidden p-4 flex flex-col justify-between shadow-xs"
                        >
                            <div className="relative aspect-video w-full rounded-xl bg-muted/60 overflow-hidden flex items-center justify-center">
                                <Skeleton className="absolute inset-0 rounded-none bg-muted/70" />
                                <div className="w-12 h-12 rounded-full bg-background/50 border border-amber-400/30 flex items-center justify-center z-10">
                                    <Award className="w-6 h-6 text-amber-500/60" />
                                </div>
                            </div>
                            <div className="space-y-2 pt-2">
                                <Skeleton className="h-4 w-28 rounded-md" />
                                <Skeleton className="h-5 w-48 rounded-md" />
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        );
    }


    // Ensure we have enough items for the scroller by duplicating if necessary
    const scrollerItems = achievements.length > 0
        ? [...achievements, ...achievements, ...achievements, ...achievements]
        : [];

    return (
        <section className="py-20 bg-muted/30 overflow-hidden">
            <div className="container px-4 md:px-6 mb-10 mx-auto">
                <div className="flex flex-col items-center justify-center space-y-4 text-center">
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">
                        Student Achievements
                    </h2>
                    <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                        Celebrating the victories and milestones of our dedicated students.
                    </p>
                </div>
            </div>

            <div className="relative w-full flex flex-col items-center justify-center overflow-hidden">
                <div className="flex w-full overflow-hidden">
                    {loading ? (
                        <div className="flex justify-center w-full py-10">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : (
                        <motion.div
                            className="flex gap-4 pr-4"
                            animate={{
                                x: ["0%", "-50%"],
                            }}
                            transition={{
                                x: {
                                    repeat: Infinity,
                                    repeatType: "loop",
                                    duration: Math.max(30, achievements.length * 5),
                                    ease: "linear",
                                },
                            }}
                            style={{ width: "fit-content" }}
                        >
                            {scrollerItems.map((item, idx) => (
                                <AchievementCard key={`${item.id}-${idx}`} item={item} />
                            ))}
                        </motion.div>
                    )}
                </div>
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1/6 bg-gradient-to-r from-background to-transparent z-10"></div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-1/6 bg-gradient-to-l from-background to-transparent z-10"></div>
            </div>
        </section>
    );
}

function AchievementCard({ item }: { item: Achievement }) {
    return (
        <div className="relative h-64 w-80 shrink-0 overflow-hidden rounded-2xl border border-border/80 dark:border-border/60 bg-card hover:border-primary/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
            <PayloadImage
                img={item.image}
                sizes="320px"
                alt={item.title}
                className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
            />
            {/* Always visible elegant bottom scrim so clients and mobile users can read the victories */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col justify-end p-4 transition-all duration-300 group-hover:from-black/95">
                <div className="flex items-center gap-1.5 mb-1">
                    <span className="p-1 rounded-md bg-primary/20 text-primary">
                        <Award className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Tournament Victory</span>
                </div>
                <h3 className="text-white font-bold text-base leading-tight drop-shadow-xs">{item.title}</h3>
                <p className="text-white/80 text-xs font-medium mt-0.5">{item.studentName}</p>
            </div>
        </div>
    );
}
