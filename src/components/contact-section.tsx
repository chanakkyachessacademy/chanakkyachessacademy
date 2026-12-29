"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    MapPin,
    Phone,
    Mail,
    Send,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Globe,
    Sparkles,
    MessageSquare,
    RotateCcw
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CONTACT_INFO } from "@/lib/constants";

interface FormFields {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
}

interface FormErrors {
    name?: string;
    email?: string;
    phone?: string;
    subject?: string;
    message?: string;
}

const QUICK_TOPICS = [
    "Book Free Assessment",
    "Beginner Foundation Course",
    "1-on-1 Masterclass",
    "Tournament Prep",
    "General Inquiry"
];

interface ContactSectionProps {
    compactTop?: boolean;
}

export function ContactSection({ compactTop = false }: ContactSectionProps = {}) {
    const [formData, setFormData] = useState<FormFields>({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: ""
    });

    const [touched, setTouched] = useState<Record<keyof FormFields, boolean>>({
        name: false,
        email: false,
        phone: false,
        subject: false,
        message: false
    });

    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [serverErrorMessage, setServerErrorMessage] = useState("");

    // Field-level validation rules
    const validateField = (field: keyof FormFields, value: string): string | undefined => {
        const trimmed = value.trim();
        switch (field) {
            case "name":
                if (!trimmed) return "Please enter your full name.";
                if (trimmed.length < 2) return "Name must be at least 2 characters.";
                return undefined;
            case "email":
                if (!trimmed) return "Please enter your email address.";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
                    return "Please enter a valid email address (e.g. student@example.com).";
                }
                return undefined;
            case "phone":
                if (trimmed && !/^[+0-9\s\-()]{7,16}$/.test(trimmed)) {
                    return "Please enter a valid phone or WhatsApp number.";
                }
                return undefined;
            case "subject":
                if (!trimmed) return "Please select or enter a subject for your inquiry.";
                if (trimmed.length < 3) return "Subject must be at least 3 characters.";
                return undefined;
            case "message":
                if (!trimmed) return "Please tell us how we can help you.";
                if (trimmed.length < 10) return `Message is too short (${trimmed.length}/10 chars minimum).`;
                return undefined;
            default:
                return undefined;
        }
    };

    // Calculate all errors
    const errors: FormErrors = {
        name: touched.name ? validateField("name", formData.name) : undefined,
        email: touched.email ? validateField("email", formData.email) : undefined,
        phone: touched.phone ? validateField("phone", formData.phone) : undefined,
        subject: touched.subject ? validateField("subject", formData.subject) : undefined,
        message: touched.message ? validateField("message", formData.message) : undefined
    };

    const isFormValid =
        !validateField("name", formData.name) &&
        !validateField("email", formData.email) &&
        !validateField("phone", formData.phone) &&
        !validateField("subject", formData.subject) &&
        !validateField("message", formData.message);

    const handleChange = (field: keyof FormFields, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (serverErrorMessage) setServerErrorMessage("");
    };

    const handleBlur = (field: keyof FormFields) => {
        setTouched(prev => ({ ...prev, [field]: true }));
    };

    const handleSelectTopic = (topic: string) => {
        setFormData(prev => ({ ...prev, subject: topic }));
        setTouched(prev => ({ ...prev, subject: true }));
        if (serverErrorMessage) setServerErrorMessage("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Mark all fields as touched to trigger visual error indicators if invalid
        setTouched({
            name: true,
            email: true,
            phone: true,
            subject: true,
            message: true
        });

        // Validate all fields
        const nameErr = validateField("name", formData.name);
        const emailErr = validateField("email", formData.email);
        const phoneErr = validateField("phone", formData.phone);
        const subjectErr = validateField("subject", formData.subject);
        const messageErr = validateField("message", formData.message);

        if (nameErr || emailErr || phoneErr || subjectErr || messageErr) {
            setStatus("error");
            setServerErrorMessage(nameErr || emailErr || phoneErr || subjectErr || messageErr || "Please correct the highlighted fields.");
            return;
        }

        setStatus("loading");
        setServerErrorMessage("");

        try {
            const payloadData = {
                name: formData.name.trim(),
                email: formData.email.trim(),
                subject: formData.phone.trim()
                    ? `[${formData.phone.trim()}] ${formData.subject.trim()}`
                    : formData.subject.trim(),
                message: formData.phone.trim()
                    ? `Contact Phone/WhatsApp: ${formData.phone.trim()}\n\n${formData.message.trim()}`
                    : formData.message.trim()
            };

            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payloadData)
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const rawError = data.error || data.errors?.[0]?.message || "Failed to send message";
                throw new Error(rawError);
            }

            setStatus("success");
        } catch (error: any) {
            setStatus("error");
            const raw = error.message || "Something went wrong. Please try again.";
            const humanized = raw.toLowerCase().includes("email")
                ? "Please enter a valid email address."
                : raw;
            setServerErrorMessage(humanized);
        }
    };

    const resetForm = () => {
        setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
        setTouched({ name: false, email: false, phone: false, subject: false, message: false });
        setStatus("idle");
        setServerErrorMessage("");
    };

    return (
        <section
            id="contact"
            className={`${compactTop ? "pt-6 pb-24" : "py-24"} bg-background relative overflow-hidden`}
        >
            {/* Background Glow */}
            <div className="absolute top-1/2 -left-48 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

            <div className="container px-4 md:px-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                    {/* Contact Info & Value Proposition */}
                    <motion.div
                        initial={{ opacity: 0, x: -40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="space-y-8"
                    >
                        <div>
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-4">
                                <Sparkles className="w-3.5 h-3.5" />
                                Direct Coach Line &amp; Admissions
                            </div>
                            <h2 className="text-3xl md:text-5xl font-heading font-extrabold tracking-tight mb-4">
                                Make Your <span className="text-gradient-brand">Next Move</span>
                            </h2>
                            <p className="text-muted-foreground text-base sm:text-lg leading-relaxed">
                                Tell us your child&apos;s playing level and preferred class time. Our team can help you choose a batch or arrange a trial assessment.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <Card className="bg-card/75 backdrop-blur-md border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-xs hover:shadow-md">
                                <CardContent className="flex items-center gap-4 p-5">
                                    <div className="bg-primary/15 text-primary p-3 rounded-2xl shrink-0 border border-primary/20">
                                        <MapPin className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-foreground text-sm sm:text-base">Academy Campus</h3>
                                        <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed mt-0.5">{CONTACT_INFO.address.includes('Your City') ? 'Ask our team for directions to your nearest branch.' : CONTACT_INFO.address}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-card/75 backdrop-blur-md border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-xs hover:shadow-md">
                                <CardContent className="flex items-center gap-4 p-5">
                                    <div className="bg-primary/15 text-primary p-3 rounded-2xl shrink-0 border border-primary/20">
                                        <Phone className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-foreground text-sm sm:text-base">Direct Phone &amp; WhatsApp</h3>
                                        <a
                                            href={`tel:${CONTACT_INFO.phone.replace(/\s+/g, '')}`}
                                            className="text-muted-foreground hover:text-primary transition-colors text-xs sm:text-sm font-mono mt-0.5 inline-block"
                                        >
                                            {CONTACT_INFO.phone}
                                        </a>
                                        <span className="text-[11px] text-emerald-500 font-medium ml-2">• Instant replies during class hours</span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-card/75 backdrop-blur-md border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-xs hover:shadow-md">
                                <CardContent className="flex items-center gap-4 p-5">
                                    <div className="bg-primary/15 text-primary p-3 rounded-2xl shrink-0 border border-primary/20">
                                        <Mail className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-foreground text-sm sm:text-base">Official Admissions Email</h3>
                                        <a
                                            href={`mailto:${CONTACT_INFO.email}`}
                                            className="text-muted-foreground hover:text-primary transition-colors text-xs sm:text-sm mt-0.5 inline-block"
                                        >
                                            {CONTACT_INFO.email}
                                        </a>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-card/75 backdrop-blur-md border border-border/80 hover:border-primary/40 transition-all duration-300 shadow-xs hover:shadow-md">
                                <CardContent className="flex items-center gap-4 p-5">
                                    <div className="bg-primary/15 text-primary p-3 rounded-2xl shrink-0 border border-primary/20">
                                        <Globe className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-foreground text-sm sm:text-base">Digital Portal &amp; Live Server</h3>
                                        <a
                                            href={CONTACT_INFO.website}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline text-xs sm:text-sm font-medium mt-0.5 inline-block truncate"
                                        >
                                            {CONTACT_INFO.website}
                                        </a>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </motion.div>

                    {/* Attractive Contact Form Card */}
                    <motion.div
                        initial={{ opacity: 0, x: 40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                    >
                        <Card className="bg-card/95 backdrop-blur-xl border border-border/90 shadow-2xl rounded-2xl overflow-hidden">
                            <div className="h-1.5 w-full bg-gradient-to-r from-primary via-amber-500 to-primary" />
                            <CardContent className="p-6 sm:p-8">
                                <AnimatePresence mode="wait">
                                    {status === "success" ? (
                                        <motion.div
                                            key="success-card"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            className="py-10 text-center space-y-5"
                                        >
                                            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 text-emerald-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                                            </div>
                                            <div className="space-y-2">
                                                <h3 className="text-2xl font-bold font-heading text-foreground">
                                                    Message Received!
                                                </h3>
                                                <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                                                    Thank you, <strong className="text-foreground">{formData.name}</strong>. Our admissions coach will review your inquiry and reach out to you within 24 hours.
                                                </p>
                                            </div>

                                            <div className="p-4 rounded-xl bg-muted/40 border border-border/60 text-xs text-left max-w-sm mx-auto space-y-1.5">
                                                <p className="text-muted-foreground">
                                                    <span className="font-semibold text-foreground">Email:</span> {formData.email}
                                                </p>
                                                {formData.phone && (
                                                    <p className="text-muted-foreground">
                                                        <span className="font-semibold text-foreground">Phone:</span> {formData.phone}
                                                    </p>
                                                )}
                                                <p className="text-muted-foreground">
                                                    <span className="font-semibold text-foreground">Topic:</span> {formData.subject}
                                                </p>
                                            </div>

                                            <Button
                                                onClick={resetForm}
                                                variant="outline"
                                                className="gap-2 border-primary/40 hover:bg-primary/10 rounded-xl"
                                            >
                                                <RotateCcw className="w-4 h-4 text-primary" />
                                                Send Another Message
                                            </Button>
                                        </motion.div>
                                    ) : (
                                        <motion.form
                                            key="contact-form"
                                            onSubmit={handleSubmit}
                                            noValidate
                                            className="space-y-5"
                                            animate={status === "error" ? { x: [-4, 4, -4, 4, 0] } : {}}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <div>
                                                <h3 className="text-xl font-bold text-foreground font-heading mb-1">
                                                    Send us an Inquiry
                                                </h3>
                                                <p className="text-xs text-muted-foreground">
                                                    Fill in your details below and our coaching team will contact you.
                                                </p>
                                            </div>

                                            {/* Quick Topic Chips */}
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                                                    What are you interested in?
                                                </label>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {QUICK_TOPICS.map((topic) => {
                                                        const isSelected = formData.subject === topic;
                                                        return (
                                                            <button
                                                                key={topic}
                                                                type="button"
                                                                onClick={() => handleSelectTopic(topic)}
                                                                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                                                                    isSelected
                                                                        ? "bg-primary text-primary-foreground border-primary font-semibold shadow-xs"
                                                                        : "bg-secondary/40 text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                                                                }`}
                                                            >
                                                                {topic}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Name & Email Row */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {/* Full Name */}
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <label htmlFor="name" className="text-xs font-semibold text-foreground">
                                                            Your Name <span className="text-primary">*</span>
                                                        </label>
                                                        {touched.name && !errors.name && (
                                                            <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium">
                                                                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Input
                                                            id="name"
                                                            placeholder="John Doe"
                                                            value={formData.name}
                                                            onChange={(e) => handleChange("name", e.target.value)}
                                                            onBlur={() => handleBlur("name")}
                                                            className={`bg-background/80 transition-all rounded-xl ${
                                                                errors.name
                                                                    ? "border-destructive focus-visible:ring-destructive/30"
                                                                    : touched.name && !errors.name
                                                                    ? "border-emerald-500/60 focus-visible:ring-emerald-500/20"
                                                                    : "border-border/80"
                                                            }`}
                                                        />
                                                    </div>
                                                    <AnimatePresence>
                                                        {errors.name && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -4 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -4 }}
                                                                className="text-xs text-destructive flex items-center gap-1 pt-0.5"
                                                            >
                                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                                {errors.name}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                </div>

                                                {/* Email Address */}
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <label htmlFor="email" className="text-xs font-semibold text-foreground">
                                                            Email Address <span className="text-primary">*</span>
                                                        </label>
                                                        {touched.email && !errors.email && (
                                                            <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium">
                                                                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Input
                                                            id="email"
                                                            type="email"
                                                            placeholder="parent@example.com"
                                                            value={formData.email}
                                                            onChange={(e) => handleChange("email", e.target.value)}
                                                            onBlur={() => handleBlur("email")}
                                                            className={`bg-background/80 transition-all rounded-xl ${
                                                                errors.email
                                                                    ? "border-destructive focus-visible:ring-destructive/30"
                                                                    : touched.email && !errors.email
                                                                    ? "border-emerald-500/60 focus-visible:ring-emerald-500/20"
                                                                    : "border-border/80"
                                                            }`}
                                                        />
                                                    </div>
                                                    <AnimatePresence>
                                                        {errors.email && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -4 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -4 }}
                                                                className="text-xs text-destructive flex items-center gap-1 pt-0.5"
                                                            >
                                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                                {errors.email}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            </div>

                                            {/* Phone / WhatsApp & Subject Row */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {/* Phone Number (Optional) */}
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <label htmlFor="phone" className="text-xs font-semibold text-foreground">
                                                            Phone / WhatsApp <span className="text-muted-foreground font-normal">(Optional)</span>
                                                        </label>
                                                        {touched.phone && formData.phone.trim() && !errors.phone && (
                                                            <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium">
                                                                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                                            </span>
                                                        )}
                                                    </div>
                                                    <Input
                                                        id="phone"
                                                        type="tel"
                                                        placeholder="+91 98765 43210"
                                                        value={formData.phone}
                                                        onChange={(e) => handleChange("phone", e.target.value)}
                                                        onBlur={() => handleBlur("phone")}
                                                        className={`bg-background/80 transition-all rounded-xl ${
                                                            errors.phone
                                                                ? "border-destructive focus-visible:ring-destructive/30"
                                                                : touched.phone && formData.phone.trim() && !errors.phone
                                                                ? "border-emerald-500/60 focus-visible:ring-emerald-500/20"
                                                                : "border-border/80"
                                                        }`}
                                                    />
                                                    <AnimatePresence>
                                                        {errors.phone && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -4 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -4 }}
                                                                className="text-xs text-destructive flex items-center gap-1 pt-0.5"
                                                            >
                                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                                {errors.phone}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                </div>

                                                {/* Subject */}
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <label htmlFor="subject" className="text-xs font-semibold text-foreground">
                                                            Subject <span className="text-primary">*</span>
                                                        </label>
                                                        {touched.subject && !errors.subject && (
                                                            <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-medium">
                                                                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                                            </span>
                                                        )}
                                                    </div>
                                                    <Input
                                                        id="subject"
                                                        placeholder="e.g. Assessment Class Inquiry"
                                                        value={formData.subject}
                                                        onChange={(e) => handleChange("subject", e.target.value)}
                                                        onBlur={() => handleBlur("subject")}
                                                        className={`bg-background/80 transition-all rounded-xl ${
                                                            errors.subject
                                                                ? "border-destructive focus-visible:ring-destructive/30"
                                                                : touched.subject && !errors.subject
                                                                ? "border-emerald-500/60 focus-visible:ring-emerald-500/20"
                                                                : "border-border/80"
                                                        }`}
                                                    />
                                                    <AnimatePresence>
                                                        {errors.subject && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -4 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -4 }}
                                                                className="text-xs text-destructive flex items-center gap-1 pt-0.5"
                                                            >
                                                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                                {errors.subject}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            </div>

                                            {/* Message Area with Character Count */}
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <label htmlFor="message" className="text-xs font-semibold text-foreground">
                                                        Detailed Message <span className="text-primary">*</span>
                                                    </label>
                                                    <span className={`text-[11px] ${
                                                        formData.message.trim().length < 10
                                                            ? "text-muted-foreground"
                                                            : "text-emerald-500 font-medium"
                                                    }`}>
                                                        {formData.message.trim().length} / 1000 chars
                                                    </span>
                                                </div>
                                                <Textarea
                                                    id="message"
                                                    placeholder="Tell us about the student's age, previous chess experience, or goals (e.g. beginner looking to compete in school tournaments)..."
                                                    value={formData.message}
                                                    maxLength={1000}
                                                    onChange={(e) => handleChange("message", e.target.value)}
                                                    onBlur={() => handleBlur("message")}
                                                    className={`min-h-[130px] bg-background/80 transition-all rounded-xl resize-y leading-relaxed ${
                                                        errors.message
                                                            ? "border-destructive focus-visible:ring-destructive/30"
                                                            : touched.message && !errors.message
                                                            ? "border-emerald-500/60 focus-visible:ring-emerald-500/20"
                                                            : "border-border/80"
                                                    }`}
                                                />
                                                <AnimatePresence>
                                                    {errors.message && (
                                                        <motion.p
                                                            initial={{ opacity: 0, y: -4 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -4 }}
                                                            className="text-xs text-destructive flex items-center gap-1 pt-0.5"
                                                        >
                                                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                                            {errors.message}
                                                        </motion.p>
                                                    )}
                                                </AnimatePresence>
                                            </div>

                                            {/* Global Server Error Alert */}
                                            <AnimatePresence>
                                                {serverErrorMessage && (
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: "auto" }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        className="flex items-center gap-2.5 text-destructive text-xs bg-destructive/10 border border-destructive/25 p-3.5 rounded-xl"
                                                    >
                                                        <AlertCircle className="w-4 h-4 shrink-0 text-destructive" />
                                                        <p className="font-medium leading-relaxed">{serverErrorMessage}</p>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            {/* Submit Button */}
                                            <Button
                                                type="submit"
                                                disabled={status === "loading"}
                                                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 text-sm sm:text-base font-bold rounded-xl transition-all shadow-lg shadow-primary/20 hover:shadow-primary/30"
                                            >
                                                {status === "loading" ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                        Sending Message...
                                                    </>
                                                ) : (
                                                    <>
                                                        Send Message
                                                        <Send className="w-4 h-4 ml-2" />
                                                    </>
                                                )}
                                            </Button>

                                            <p className="text-[11px] text-muted-foreground text-center">
                                                🔒 Your personal information is encrypted and strictly used to coordinate your academy classes.
                                            </p>
                                        </motion.form>
                                    )}
                                </AnimatePresence>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
