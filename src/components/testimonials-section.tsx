"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote, Award, CheckCircle } from "lucide-react";
import { academyConfig } from "@/config/academy.config";

interface Testimonial {
    name: string;
    role: string;
    rating: number;
    title: string;
    content: string;
    achievement?: string;
    verified: boolean;
}

const testimonials: Testimonial[] = [
    {
        name: "S. Karthikeyan",
        role: "Parent of Ashwin (Age 11)",
        rating: 5,
        title: "From 1050 to 1540 FIDE in under a year!",
        content: `Coach ${academyConfig.coach.name}'s methodical approach to tactics and endgame calculation completely transformed Ashwin's confidence. Ashwin recently won the State Junior Championship. The personalized analysis after every game is priceless.`,
        achievement: "State Junior Champion",
        verified: true,
    },
    {
        name: "Meera Sundaram",
        role: "Parent of Diya (Age 8)",
        rating: 5,
        title: "Remarkable boost in focus and patience",
        content: "We initially enrolled Diya to improve her focus and concentration. Within 6 months, not only has her school attention span dramatically improved, but she absolutely loves solving the daily academy puzzles and participating in weekend blitz.",
        achievement: "State Participant & Silver Medalist",
        verified: true,
    },
    {
        name: "R. Venkatesh",
        role: "FIDE Rated Club Player (Age 24)",
        rating: 5,
        title: `Best chess academy in ${academyConfig.contact.city} by far`,
        content: `As an adult competitive player, finding serious coaching with grandmaster opening prep was difficult. ${academyConfig.coach.name} helped rebuild my Sicilian Defense and pawn break understanding. Jumped 210 points in just two FIDE tournaments.`,
        achievement: "1820 FIDE Rated",
        verified: true,
    },
    {
        name: "Anand Raj",
        role: "Parent of Tejas (Age 13)",
        rating: 5,
        title: "The online training suite is extraordinary",
        content: `We live outside ${academyConfig.contact.city} and take online sessions. The interactive boards, Stockfish analysis, and video lessons make the experience as immersive as in-person coaching. Coach's dedication to every student is extraordinary.`,
        achievement: "National Junior Qualifier",
        verified: true,
    },
];

export function TestimonialsSection() {
    return (
        <section id="testimonials" className="py-24 bg-secondary/5 relative overflow-hidden border-t border-border/40">
            {/* Background pattern */}
            <div 
                className="absolute inset-0 opacity-[0.02] dark:opacity-[0.035] text-foreground pointer-events-none"
                style={{
                    backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                    backgroundSize: "28px 28px"
                }}
            />

            <div className="container px-4 md:px-6 relative z-10">
                {/* Header */}
                <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
                    <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-primary" />
                        Verified Google Reviews ({academyConfig.rating.reviews}+ Reviews)
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        Stories of <span className="text-gradient-brand">Champions &amp; Pride</span>
                    </h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        Hear directly from our students and parents whose lives, ratings, and mental discipline have been transformed by our academy.
                    </p>
                </div>

                {/* Testimonial Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
                    {testimonials.map((test, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.1 }}
                        >
                            <Card className="h-full bg-card/90 dark:bg-card/75 backdrop-blur-md border-border/80 dark:border-border/60 hover:border-primary/50 transition-all duration-300 shadow-xs hover:shadow-xl hover:-translate-y-1 flex flex-col justify-between">
                                <CardContent className="p-8 space-y-5">
                                    {/* Rating Stars and Quote Icon */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1">
                                            {Array.from({ length: test.rating }).map((_, i) => (
                                                <Star key={i} className="w-4 h-4 fill-primary text-primary" />
                                            ))}
                                        </div>
                                        <Quote className="w-8 h-8 text-primary/20" />
                                    </div>

                                    {/* Testimonial Title */}
                                    <h4 className="text-lg font-bold font-heading text-foreground">
                                        &ldquo;{test.title}&rdquo;
                                    </h4>

                                    {/* Testimonial Content */}
                                    <p className="text-muted-foreground text-sm leading-relaxed">
                                        {test.content}
                                    </p>

                                    {/* Achievement Tag */}
                                    {test.achievement && (
                                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold text-primary">
                                            <Award className="w-3.5 h-3.5" />
                                            <span>{test.achievement}</span>
                                        </div>
                                    )}

                                    {/* Author Info */}
                                    <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                                        <div>
                                            <p className="font-bold text-foreground text-sm">{test.name}</p>
                                            <p className="text-xs text-muted-foreground">{test.role}</p>
                                        </div>
                                        {test.verified && (
                                            <div className="flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
                                                <CheckCircle className="w-3.5 h-3.5" />
                                                <span>Verified</span>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>

                {/* Google Review Badge Banner */}
                <div className="text-center mt-12">
                    <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-card border border-border/80 shadow-md">
                        <span className="font-bold text-foreground text-sm">{academyConfig.rating.platform}</span>
                        <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                            <span className="font-bold text-foreground text-sm">{academyConfig.rating.score}</span>
                        </div>
                        <span className="text-muted-foreground text-xs">•</span>
                        <span className="text-muted-foreground text-xs font-medium">Based on {academyConfig.rating.reviews}+ Parent Reviews</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
