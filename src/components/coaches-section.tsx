"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Twitter, Linkedin, Instagram, Award, Star, GraduationCap, Users, Facebook, Youtube } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/constants";
import { academyConfig } from "@/config/academy.config";

export function CoachesSection() {
    return (
        <section id="coaches" className="py-24 bg-secondary/5 relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04] text-foreground pointer-events-none"
                style={{
                    backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                    backgroundSize: "30px 30px"
                }}
            />

            <div className="container px-4 md:px-6 relative z-10">
                <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
                    <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm">
                        Meet Your Mentor
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        Learn from a <span className="text-gradient-brand">Master</span>
                    </h2>
                </div>

                <div className="max-w-5xl mx-auto">
                    <Card className="bg-card/90 dark:bg-card/70 backdrop-blur-md border-border/80 dark:border-border/60 hover:border-primary/50 transition-colors shadow-lg overflow-hidden">
                        <CardContent className="p-0">
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div className="relative h-[400px] md:h-auto">
                                    <Image
                                        src="/images/coach-maheswaran.webp"
                                        alt={`${academyConfig.coach.name} - ${academyConfig.name}`}
                                        fill
                                        sizes="(max-width: 768px) 100vw, 50vw"
                                        className="object-cover object-top"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-background/90" />
                                </div>

                                <div className="p-8 md:p-12 flex flex-col justify-center space-y-6">
                                    <div>
                                        <h3 className="text-3xl font-bold font-heading mb-2">{academyConfig.coach.name}</h3>
                                        <p className="text-primary font-medium text-lg">{academyConfig.coach.title} • {academyConfig.name}</p>
                                    </div>

                                    <p className="text-muted-foreground leading-relaxed">
                                        {academyConfig.coach.bio}
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-lg">
                                                <Star className="w-5 h-5 text-primary fill-primary" />
                                            </div>
                                            <span className="text-sm font-medium">{academyConfig.rating.score} ★ Rated ({academyConfig.rating.reviews} Reviews)</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-lg">
                                                <Award className="w-5 h-5 text-primary" />
                                            </div>
                                            <span className="text-sm font-medium">{academyConfig.coach.fideRating || academyConfig.coach.fideTitle}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-lg">
                                                <GraduationCap className="w-5 h-5 text-primary" />
                                            </div>
                                            <span className="text-sm font-medium">{academyConfig.coach.experience}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-lg">
                                                <Users className="w-5 h-5 text-primary" />
                                            </div>
                                            <span className="text-sm font-medium">{academyConfig.coach.studentsCount}</span>
                                        </div>
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                            <Facebook className="w-5 h-5" />
                                        </a>
                                        <a href={SOCIAL_LINKS.twitter} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                            <Twitter className="w-5 h-5" />
                                        </a>
                                        <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                            <Instagram className="w-5 h-5" />
                                        </a>
                                        <a href={SOCIAL_LINKS.linkedin} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                            <Linkedin className="w-5 h-5" />
                                        </a>
                                        <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                            <Youtube className="w-5 h-5" />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </section>
    );
}
