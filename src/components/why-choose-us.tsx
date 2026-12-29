"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import {
    Users,
    Award,
    Cpu,
    Trophy,
    Video,
    CalendarCheck,
    Check,
    X,
    Star
} from "lucide-react";
import { academyConfig } from "@/config/academy.config";

const advantages = [
    {
        icon: Users,
        title: "Intimate 1:8 Batch Ratio",
        description: "Small focused groups ensure every single move, game, and question receives individual coach attention rather than getting lost in crowded rooms.",
    },
    {
        icon: Award,
        title: "FIDE-Certified Curriculum",
        description: "Structured progressive learning materials designed around official World Chess Federation (FIDE) training standards.",
    },
    {
        icon: Cpu,
        title: "Stockfish 17 AI Integration",
        description: "Students learn directly on our custom platform powered by the world's strongest chess engine with evaluation graphs and blunder logs.",
    },
    {
        icon: Trophy,
        title: "Active Tournament Sponsorship",
        description: "We guide, register, and mentally condition students for official District, State, and National rated FIDE events.",
    },
    {
        icon: Video,
        title: "On-Demand Video Masterclasses",
        description: "Access curated lesson recordings, opening drills, and endgame puzzles 24/7 from home to reinforce classroom concepts.",
    },
    {
        icon: CalendarCheck,
        title: "Transparent Parent Progress",
        description: "Receive detailed monthly performance reports, puzzle Elo tracking, attendance records, and personalized coach feedback.",
    },
];

const comparisonRows = [
    {
        feature: "Coach-to-Student Ratio",
        us: "Max 1:8 or 1:1 Private",
        others: "25+ Students / Batch",
    },
    {
        feature: "Custom Engine Game Analysis",
        us: "Stockfish 17.1 AI Built-In",
        others: "Manual or None",
    },
    {
        feature: "Daily Rating-Calibrated Puzzles",
        us: "Included & Auto-Tracked",
        others: "Paper Books / Generic",
    },
    {
        feature: "Tournament Guidance & Escort",
        us: "Direct Coach Mentorship",
        others: "Unassisted / Parents on Own",
    },
    {
        feature: "Parent Analytics Dashboard",
        us: "Live Portal & Attendance",
        others: "Infrequent / Verbal Only",
    },
];

export function WhyChooseUsSection() {
    return (
        <section id="why-choose-us" className="py-24 bg-background relative overflow-hidden">
            <div className="container px-4 md:px-6 relative z-10">
                {/* Header with 3D Trophy accent */}
                <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
                    <div className="inline-flex items-center gap-2">
                        <div className="w-8 h-8 relative drop-shadow-md">
                            <Image
                                src="/images/3d/3d-trophy.webp"
                                alt="3D Trophy"
                                fill
                                sizes="32px"
                                className="object-contain"
                            />
                        </div>
                        <Badge variant="outline" className="border-primary/50 text-primary px-3.5 py-1 text-sm inline-flex items-center gap-1.5">
                            <Star className="w-3.5 h-3.5 fill-primary" />
                            The Academy Distinction
                        </Badge>
                    </div>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        Why Discerning Parents &amp; Players <span className="text-gradient-brand">Choose Us</span>
                    </h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        We don&apos;t just teach moves—we cultivate disciplined strategic minds capable of out-calculating opponents in chess and life.
                    </p>
                </div>

                {/* 6 Grid Advantage Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
                    {advantages.map((adv, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.08 }}
                            className="p-6 rounded-2xl bg-card/60 backdrop-blur-md border border-border/80 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                        >
                            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">
                                <adv.icon className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-bold font-heading text-foreground mb-2">
                                {adv.title}
                            </h3>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {adv.description}
                            </p>
                        </motion.div>
                    ))}
                </div>

                {/* Comparison Card with Image Background - Fast WebP */}
                <div className="relative rounded-3xl overflow-hidden border border-border/80 bg-card shadow-2xl">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                        {/* Left Info / Table */}
                        <div className="lg:col-span-7 p-8 md:p-12">
                            <Badge className="bg-primary/20 text-primary border-primary/30 text-xs px-3 py-1 mb-4">
                                Direct Academy Comparison
                            </Badge>
                            <h3 className="text-2xl md:text-3xl font-heading font-bold mb-6 text-foreground">
                                How We Compare with Ordinary Coaching Centers
                            </h3>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border/60 text-xs uppercase tracking-wider text-muted-foreground">
                                            <th className="pb-3 font-semibold">Program Pillar</th>
                                            <th className="pb-3 font-semibold text-primary">{academyConfig.shortName} Academy</th>
                                            <th className="pb-3 font-semibold">Typical Centers</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/40">
                                        {comparisonRows.map((row, i) => (
                                            <tr key={i} className="hover:bg-secondary/20 transition-colors">
                                                <td className="py-3.5 font-medium text-foreground">{row.feature}</td>
                                                <td className="py-3.5 font-bold text-primary flex items-center gap-1.5">
                                                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                                                    <span>{row.us}</span>
                                                </td>
                                                <td className="py-3.5 text-muted-foreground flex-nowrap">
                                                    <span className="flex items-center gap-1.5 opacity-80">
                                                        <X className="w-3.5 h-3.5 text-destructive shrink-0" />
                                                        <span>{row.others}</span>
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Right Decorative Chess Image */}
                        <div className="lg:col-span-5 relative h-80 lg:h-full min-h-[350px]">
                            <Image
                                src="/images/chess-grandmaster.webp"
                                alt="Grandmaster Chess Board"
                                fill
                                sizes="(max-width: 1024px) 100vw, 450px"
                                loading="lazy"
                                className="object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent lg:bg-gradient-to-l" />
                            <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-background/85 backdrop-blur-md border border-white/10 shadow-xl">
                                <p className="text-xs font-semibold text-primary uppercase tracking-wider">{academyConfig.coach.name}&apos;s Motto</p>
                                <p className="text-sm font-medium italic text-foreground mt-1">
                                    &ldquo;Every master was once a beginner. The difference is the discipline of daily practice and the right mentor.&rdquo;
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
