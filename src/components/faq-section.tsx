"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { HelpCircle, ChevronDown } from "lucide-react";
import { academyConfig } from "@/config/academy.config";

interface FaqItem {
    question: string;
    answer: string;
}

const faqs: FaqItem[] = [
    {
        question: "What is the recommended age for a child to start chess?",
        answer: "Children can start as early as 5 years old. At this age, their brains have tremendous neuroplasticity and quickly grasp spatial geometry, piece movements, and turn-taking discipline. We offer specialized introductory play-and-learn modules for ages 5-7.",
    },
    {
        question: `Do you offer both classroom sessions in ${academyConfig.contact.city} and online coaching?`,
        answer: `Yes! We operate full physical classroom coaching in our ${academyConfig.contact.city} campus with regulation tournament chessboards, clocks, and demonstration boards. Simultaneously, we run high-definition interactive online sessions for students across India, Singapore, the Middle East, the US, and the UK.`,
    },
    {
        question: "How do you evaluate and place new students?",
        answer: `Every student begins with a complimentary 30-minute one-on-one skill assessment with ${academyConfig.coach.name}. We evaluate their calculation depth, tactical pattern recognition, and game understanding to place them in the optimal small batch.`,
    },
    {
        question: "How does the academy support tournament participation?",
        answer: `We actively sponsor and register our students in official District, State, and National FIDE tournaments. ${academyConfig.coach.name} frequently travels with our tournament contingent to provide pre-game opening prep, psychological support, and post-game debriefs.`,
    },
    {
        question: "What equipment or computer setup is needed for online classes?",
        answer: "All you need is a laptop, desktop, or tablet with a stable internet connection. Our web platform operates directly in any modern browser—no special software downloads or licenses are needed.",
    },
    {
        question: "Can working adults or college students join the training?",
        answer: "Absolutely. We offer dedicated evening and weekend batches for adult club players, college students, and FIDE rating aspirants looking to sharpen their opening repertoires and calculation speed.",
    },
];

export function FaqSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const toggleFaq = (idx: number) => {
        setOpenIndex(openIndex === idx ? null : idx);
    };

    return (
        <section id="faq" className="py-24 bg-background relative overflow-hidden border-t border-border/40">
            <div className="container px-4 md:px-6 relative z-10 max-w-4xl mx-auto">
                {/* Header */}
                <div className="text-center mb-16 space-y-4">
                    <Badge variant="outline" className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        Clear Answers
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
                        Frequently Asked <span className="text-gradient-brand">Questions</span>
                    </h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        Got questions before enrolling? Here are answers to the most common queries from parents and prospective champions.
                    </p>
                </div>

                {/* FAQ List */}
                <div className="space-y-4">
                    {faqs.map((faq, idx) => {
                        const isOpen = openIndex === idx;
                        return (
                            <div
                                key={idx}
                                className={`rounded-2xl transition-colors duration-200 border ${
                                    isOpen
                                        ? "bg-card border-primary/50 shadow-md"
                                        : "bg-card/40 border-border/60 hover:border-primary/30"
                                }`}
                            >
                                <button
                                    onClick={() => toggleFaq(idx)}
                                    className="w-full p-6 text-left flex items-center justify-between gap-4 font-heading font-bold text-base md:text-lg text-foreground"
                                >
                                    <span>{faq.question}</span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                                            isOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>
                                <AnimatePresence>
                                    {isOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-6 pb-6 pt-1 text-muted-foreground text-sm md:text-base leading-relaxed border-t border-border/30">
                                                {faq.answer}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
