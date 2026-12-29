"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Calendar,
    Clock,
    Trophy,
    MapPin,
    ArrowRight,
    Swords
} from "lucide-react";

import { academyConfig } from "@/config/academy.config";

interface EventItem {
    id: string;
    title: string;
    date: string;
    time: string;
    category: string;
    format: string;
    location: string;
    prize: string;
    image: string;
    badge: string;
}

const upcomingEvents: EventItem[] = [
    {
        id: "evt-1",
        title: `${academyConfig.name} Youth Rapid Championship`,
        date: "Sunday, Next Month",
        time: "09:30 AM - 04:30 PM",
        category: "Under 10, U-14 & Open",
        format: "5 Rounds Swiss (15 mins + 10s)",
        location: `${academyConfig.contact.city} Campus & Live Arena`,
        prize: "₹15,000 + Trophies for Top 10",
        image: "/images/demo/tourney-academy-open.webp",
        badge: "Flagship Event",
    },
    {
        id: "evt-2",
        title: "Grandmaster Tactics & Sacrifices Masterclass",
        date: "Upcoming Weekend",
        time: "06:00 PM - 08:30 PM",
        category: "Intermediate to Advanced",
        format: "Interactive 2.5 hr Deep-Dive",
        location: "Interactive Online Arena",
        prize: "Course Certificate & PGN Repertoire",
        image: "/images/demo/post-tactical-patterns.webp",
        badge: "Special Workshop",
    },
    {
        id: "evt-3",
        title: "Weekly Friday Blitz Arena (Rated 3+2)",
        date: "Every Friday Evening",
        time: "07:00 PM - 08:30 PM",
        category: "All Academy Students",
        format: "9 Rounds Blitz Arena",
        location: "Academy Online Server",
        prize: "Leaderboard Points & Medals",
        image: "/images/demo/tourney-tatasteel.webp",
        badge: "Weekly Ritual",
    },
];

export function UpcomingEventsSection() {
    return (
        <section id="events" className="py-24 bg-background relative overflow-hidden">
            <div className="container px-4 md:px-6 relative z-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
                    <div className="max-w-2xl space-y-4">
                        <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5">
                            <Swords className="w-3.5 h-3.5" />
                            Live Competition
                        </Badge>
                        <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                            Upcoming <span className="text-gradient-brand">Tournaments &amp; Events</span>
                        </h2>
                        <p className="text-muted-foreground text-lg">
                            True mastery is forged on the tournament battleground. Register your child for our regular competitive clashes.
                        </p>
                    </div>
                    <div>
                        <Button asChild variant="outline" size="lg" className="border-primary/40 hover:bg-primary/10 rounded-xl">
                            <Link href="/tournaments">
                                View Full Tournament Calendar
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Events Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {upcomingEvents.map((evt, idx) => (
                        <motion.div
                            key={evt.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.1 }}
                            className="group h-full"
                        >
                            <div className="h-full rounded-2xl bg-card border border-border/70 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 flex flex-col overflow-hidden">
                                <div className="relative h-44 w-full overflow-hidden">
                                    <Image
                                        src={evt.image}
                                        alt={evt.title}
                                        fill
                                        sizes="(max-width: 768px) 100vw, 33vw"
                                        loading="lazy"
                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
                                    <div className="absolute top-3 right-3">
                                        <Badge className="bg-primary text-primary-foreground font-semibold text-xs px-2.5 py-1">
                                            {evt.badge}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="p-6 flex flex-col flex-grow justify-between space-y-4">
                                    <div>
                                        <h3 className="text-lg font-bold font-heading text-foreground mb-3 group-hover:text-primary transition-colors">
                                            {evt.title}
                                        </h3>

                                        <div className="space-y-2 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4 text-primary shrink-0" />
                                                <span className="font-medium text-foreground">{evt.date}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-primary shrink-0" />
                                                <span>{evt.time}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                                                <span className="font-semibold text-amber-500">{evt.prize}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                                                <span>{evt.location}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <Button asChild variant="secondary" className="w-full bg-secondary/90 hover:bg-primary hover:text-primary-foreground transition-all rounded-xl mt-4">
                                        <Link href="/tournaments">
                                            Register For Event
                                            <ArrowRight className="w-4 h-4 ml-2" />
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
