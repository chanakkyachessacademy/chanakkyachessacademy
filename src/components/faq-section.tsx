'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { HelpCircle, ChevronDown } from 'lucide-react'
import { academyConfig } from '@/config/academy.config'

interface FaqItem {
  question: string
  answer: string
}

const faqs: FaqItem[] = [
  {
    question: 'Who can join online classes?',
    answer: 'Students aged 4 to 17 can join from anywhere in the world.',
  },
  {
    question: 'How often do classes meet?',
    answer:
      'Online and in-person classes meet twice a week. Call the academy for the current batch timings.',
  },
  {
    question: 'What are the monthly fees?',
    answer:
      'In-person classes cost ₹700 per month. Online classes range from ₹2,000 to ₹7,000 per month.',
  },
  {
    question: 'How do I choose a branch?',
    answer: `Contact R. Vinodh on ${academyConfig.contact.phone} to check the nearest location and available batches.`,
  },
]
export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggleFaq = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx)
  }

  return (
    <section
      id="faq"
      className="py-24 bg-background relative overflow-hidden border-t border-border/40"
    >
      <div className="container px-4 md:px-6 relative z-10 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16 space-y-4">
          <Badge
            variant="outline"
            className="border-primary/50 text-primary px-4 py-1 text-sm inline-flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Clear Answers
          </Badge>
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
            Frequently Asked <span className="text-gradient-brand">Questions</span>
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Got questions before enrolling? Here are answers to the most common queries from parents
            and prospective champions.
          </p>
        </div>

        {/* FAQ List */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={idx}
                className={`rounded-2xl transition-colors duration-200 border ${
                  isOpen
                    ? 'bg-card border-primary/50 shadow-md'
                    : 'bg-card/40 border-border/60 hover:border-primary/30'
                }`}
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 font-heading font-bold text-base md:text-lg text-foreground"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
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
            )
          })}
        </div>
      </div>
    </section>
  )
}
