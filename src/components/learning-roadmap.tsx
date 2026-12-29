"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    CheckCircle2,
    Compass,
    ArrowRight,
    Trophy,
    ShieldCheck,
    Target
} from "lucide-react";

interface Stage {
    id: string;
    piece: string;
    piece3dImage: string;
    level: string;
    targetRating: string;
    title: string;
    subtitle: string;
    image: string;
    description: string;
    topics: string[];
    outcomes: string[];
}

const stages: Stage[] = [
    {
        id: "stage-1",
        piece: "Pawn to Knight",
        piece3dImage: "/images/3d/3d-pawn.webp",
        level: "Beginner Foundations",
        targetRating: "Unrated → 1000 Elo",
        title: "The Foundations of the Royal Game",
        subtitle: "Building Rock-Solid Intuition & Board Awareness",
        image: "/images/chess-kids.webp",
        description: "Perfect for young beginners and casual enthusiasts. We transform raw curiosity into disciplined calculation, teaching proper board vision and fundamental chess etiquette.",
        topics: [
            "Piece movement, values & coordination",
            "King safety & castling principles",
            "Essential checkmate patterns (Ladder, Queen & Rook)",
            "Elementary opening principles (Center control, minor piece development)",
            "Basic tactical awareness: undefended pieces & hanging squares",
        ],
        outcomes: [
            "Play full games without leaving free pieces",
            "Execute standard opening setups confidently",
            "Deliver clean checkmates when ahead in material",
            "Compete comfortably in friendly club matches",
        ],
    },
    {
        id: "stage-2",
        piece: "Bishop & Knight",
        piece3dImage: "/images/3d/3d-knight.webp",
        level: "Intermediate Tactician",
        targetRating: "1000 → 1400 Elo",
        title: "Tactical Combinations & Repertoire",
        subtitle: "Sharpening Combinative Vision & Board Attack",
        image: "/images/chess-mastery.webp",
        description: "Students learn to spot multi-move combinations before they appear on the board. We introduce structured opening systems and middle-game tactical weapons.",
        topics: [
            "Forks, pins, skewers, discovered attacks, and double checks",
            "Removing the defender & deflection motifs",
            "Structured opening repertoire for White and Black",
            "Pawn structures: isolated, doubled, and passed pawns",
            "King and Pawn endgame fundamentals (Opposition, Square rule)",
        ],
        outcomes: [
            "Calculate 3 to 4 moves ahead systematically",
            "Punish common opponent tactical blunders",
            "Navigate complex middle-game skirmishes",
            "Achieve official District & State tournament eligibility",
        ],
    },
    {
        id: "stage-3",
        piece: "Rook to Queen",
        piece3dImage: "/images/3d/3d-rook.webp",
        level: "Advanced Strategist",
        targetRating: "1400 → 1800 Elo",
        title: "Positional Mastery & Deep Calculation",
        subtitle: "Mastering Prophylaxis, Outposts & Endgames",
        image: "/images/chess-coaching-session.webp",
        description: "Moving beyond basic tactics into positional maneuvering. Students master weak squares, open file dominance, piece trades, and theoretical endgames.",
        topics: [
            "Prophylaxis: anticipating opponent threats in advance",
            "Outposts, pawn breaks, and space advantage creation",
            "Rook & minor piece theoretical endgames (Lucena & Philidor)",
            "Dynamic imbalances: Bishop pair vs Knight tandem",
            "Deep game analysis using Stockfish engine evaluations",
        ],
        outcomes: [
            "Formulate multi-phase strategic plans in quiet positions",
            "Convert technical winning endgames with flawless precision",
            "Handle time trouble with composure and precision",
            "Earn formal FIDE International Rating certification",
        ],
    },
    {
        id: "stage-4",
        piece: "The Sovereign King",
        piece3dImage: "/images/3d/3d-king.webp",
        level: "Master / Tournament Elite",
        targetRating: "1800 → 2200+ FIDE",
        title: "Championship Conditioning & FIDE Title Aspirations",
        subtitle: "Elite Mentorship for State & National Contenders",
        image: "/images/chess-tournament.webp",
        description: "Intensive training tailored for high-ranking tournament contenders. Focuses on psychological resilience, opening novelty preparation, and clock management.",
        topics: [
            "Custom opening preparation tailored to specific opponents",
            "Complex calculation tree pruning and candidate move evaluation",
            "Psychological fortitude in high-stakes classical matches",
            "Deep historical master game deconstruction (Kasparov, Carlsen)",
            "Tournament stamina, clock discipline, and recovery routines",
        ],
        outcomes: [
            "Compete for podium finishes at State and National championships",
            "Target Candidate Master (CM) and FIDE Master (FM) norms",
            "Possess a battle-tested opening repertoire across all variations",
            "Play with grandmaster-level positional depth and clarity",
        ],
    },
];

export function LearningRoadmapSection() {
    const [activeStageId, setActiveStageId] = useState(stages[0].id);
    const activeStage = stages.find((s) => s.id === activeStageId) || stages[0];

    return (
        <section id="roadmap" className="py-24 bg-secondary/5 relative overflow-hidden border-y border-border/40">
            <div className="container px-4 md:px-6 relative z-10">
                {/* Section Header */}
                <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
                    <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" />
                        Proven Syllabus
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        The Road to <span className="text-gradient-brand">Chess Mastery</span>
                    </h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        A structured 4-stage progressive curriculum engineered to guide students step-by-step from their first move to rated tournament glory.
                    </p>
                </div>

                    {/* Stage Selection Navigation Pills with 3D Pieces */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 max-w-4xl mx-auto mb-12">
                        {stages.map((stage, idx) => {
                            const isActive = stage.id === activeStageId;
                            return (
                                <button
                                    key={stage.id}
                                    onClick={() => setActiveStageId(stage.id)}
                                    className={`text-left p-3.5 sm:p-4 rounded-2xl transition-all duration-300 relative border flex flex-col justify-between ${
                                        isActive
                                            ? "bg-card border-primary shadow-xl shadow-primary/10 ring-1 ring-primary/40 -translate-y-1"
                                            : "bg-card/40 border-border/60 hover:border-primary/30 hover:bg-card/70"
                                    }`}
                                >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="relative w-10 h-10 sm:w-12 sm:h-12 drop-shadow-md">
                                        <Image
                                            src={stage.piece3dImage}
                                            alt={stage.piece}
                                            fill
                                            sizes="48px"
                                            className="object-contain"
                                        />
                                    </div>
                                    <Badge variant={isActive ? "default" : "secondary"} className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5">
                                        Stage {idx + 1}
                                    </Badge>
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground line-clamp-1">{stage.level}</h4>
                                    <p className="text-xs text-primary font-semibold mt-0.5">{stage.targetRating}</p>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Stage Detail Card */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeStage.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -16 }}
                        transition={{ duration: 0.35 }}
                        className="max-w-5xl mx-auto rounded-3xl bg-card border border-border/80 shadow-2xl overflow-hidden"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
                            {/* Left Visual Column with 3D overlay */}
                            <div className="lg:col-span-5 relative min-h-[320px] lg:min-h-full">
                                <Image
                                    src={activeStage.image}
                                    alt={activeStage.title}
                                    fill
                                    sizes="(max-width: 1024px) 100vw, 420px"
                                    className="object-cover"
                                    loading="lazy"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent lg:bg-gradient-to-r" />
                                
                                {/* 3D Floating Piece Avatar in Detail View */}
                                <div className="absolute top-4 right-4 z-10 w-20 h-20 drop-shadow-[0_10px_20px_rgba(245,158,11,0.35)]">
                                    <Image
                                        src={activeStage.piece3dImage}
                                        alt={activeStage.piece}
                                        fill
                                        sizes="80px"
                                        className="object-contain"
                                    />
                                </div>

                                <div className="absolute bottom-6 left-6 right-6">
                                    <div className="bg-background/90 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 relative drop-shadow-md shrink-0">
                                                <Image
                                                    src={activeStage.piece3dImage}
                                                    alt={activeStage.piece}
                                                    fill
                                                    sizes="40px"
                                                    className="object-contain"
                                                />
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Target Rating</p>
                                                <p className="text-base font-bold text-foreground">{activeStage.targetRating}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Content Column */}
                            <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-between space-y-6">
                                <div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-3">
                                        <Target className="w-3.5 h-3.5" />
                                        <span>{activeStage.level}</span>
                                    </div>

                                    <h3 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
                                        {activeStage.title}
                                    </h3>
                                    <p className="text-primary font-medium text-sm mb-4">
                                        {activeStage.subtitle}
                                    </p>
                                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                                        {activeStage.description}
                                    </p>

                                    {/* Topics Covered */}
                                    <div className="mb-6">
                                        <h5 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 mb-3">
                                            <ShieldCheck className="w-4 h-4 text-primary" />
                                            Core Training Syllabus
                                        </h5>
                                        <ul className="grid grid-cols-1 gap-2">
                                            {activeStage.topics.map((topic, i) => (
                                                <li key={i} className="flex items-start gap-2 text-xs md:text-sm text-foreground/80">
                                                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                                    <span>{topic}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Expected Outcomes */}
                                    <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                                        <h5 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                                            <Trophy className="w-4 h-4 text-primary" />
                                            Key Milestones Achieved
                                        </h5>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {activeStage.outcomes.map((outcome, i) => (
                                                <div key={i} className="text-xs text-muted-foreground flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                    <span>{outcome}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 border-t border-border/60">
                                    <Button asChild className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-2.5 rounded-xl">
                                        <Link href="/book-session">
                                            Enroll in This Level
                                            <ArrowRight className="w-4 h-4 ml-2" />
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline" className="w-full sm:w-auto border-border/80 hover:bg-secondary/40 rounded-xl">
                                        <Link href="/#courses">
                                            Compare Tuition Plans
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </section>
    );
}
