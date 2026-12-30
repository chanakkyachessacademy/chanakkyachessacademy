'use client'

import { useAIAvailability } from './availability'
import { usePathname } from 'next/navigation'
import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Loader2,
  ChevronDown,
  Trophy,
  HelpCircle,
  Minimize2,
  Maximize2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { academyConfig } from '@/config/academy.config'
import { MarkdownMessage } from './markdown-message'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

const QUICK_PROMPTS = [
  '⚡ How do I spot tactical motifs in quiet positions?',
  '🛡️ What are the key strategic ideas in the Sicilian Defense?',
  '🏆 How should I mentally prepare for my first FIDE tournament?',
  '♟️ What is an isolated pawn and how do I attack it?',
]

export function AICoachWidget() {
  const pathname = usePathname()
  // Keep invitations, turn indicators and match controls clear on small screens.
  if (pathname === '/register' || pathname === '/login' || pathname === '/play' || pathname.startsWith('/play/') || pathname.startsWith('/tournaments/')) return null
  return <CoachChat />
}

function CoachChat() {
  const { chat } = useAIAvailability()
  return chat ? <EnabledCoachWidget /> : null
}

function EnabledCoachWidget() {
  const pathname = usePathname()
  const [contactVisible, setContactVisible] = useState(false)
  useEffect(() => {
    const contact = document.getElementById('contact')
    if (!contact) {
      setContactVisible(false)
      return
    }
    const observer = new IntersectionObserver(([entry]) => setContactVisible(entry.isIntersecting))
    observer.observe(contact)
    return () => observer.disconnect()
  }, [pathname])
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am your AI Grandmaster Coach at **${academyConfig.name}**.\n\nAsk me about opening preparation, tactical calculations, endgame technique, or tournament strategy. What are you training today?`,
      timestamp: 'Just now',
    },
  ])

  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current && isOpen && !isMinimized) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isOpen, isMinimized, isLoading])

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim()
    if (!text || isLoading) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: 'Just now',
    }

    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setInput('')
    setIsLoading(true)

    try {
      const historyForApi = [...messages, userMsg]
        .filter((m) => m.id !== 'welcome' && !m.id.startsWith('err-'))
        .slice(-4)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }))

      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyForApi }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get coach response')
      }

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'Great question! Always focus on candidate moves and piece coordination.',
        timestamp: 'Just now',
      }

      setMessages((prev) => [...prev, assistantMsg])
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `Sorry, I encountered an issue: ${error.message || 'Please check your connection or try again.'}`,
        timestamp: 'Just now',
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <>
      {/* Floating Trigger Button */}
      <AnimatePresence>
        {!isOpen && !contactVisible && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40"
          >
            <button
              onClick={() => setIsOpen(true)}
              className="group relative flex items-center gap-2 sm:gap-2.5 px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-primary text-primary-foreground font-semibold shadow-xl brand-glow hover:scale-105 active:scale-95 transition-all duration-300"
              aria-label="Open AI Chess Coach Chat"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-primary-foreground animate-pulse" />
              </div>
              <span className="sr-only sm:not-sr-only sm:text-sm tracking-wide">Ask AI Coach</span>
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Chat Modal / Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              height: isMinimized ? 'auto' : '560px',
            }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[410px] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] rounded-2xl bg-card border border-border shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-3.5 bg-secondary/80 dark:bg-card border-b border-border flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-heading font-bold text-sm text-foreground truncate">
                      AI Grandmaster Coach
                    </h3>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/30">
                      Live
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {academyConfig.coach.title} {academyConfig.coach.name}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  title={isMinimized ? 'Expand' : 'Minimize'}
                >
                  {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Content (When not minimized) */}
            {!isMinimized && (
              <>
                {/* Messages Stream */}
                <div
                  ref={scrollRef}
                  className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs sm:text-sm bg-background/50"
                >
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {m.role === 'assistant' && (
                        <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Bot className="w-3.5 h-3.5" />
                        </div>
                      )}

                      <div
                        className={`rounded-2xl px-3.5 py-2.5 max-w-[86%] leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-primary text-primary-foreground font-medium rounded-br-xs shadow-xs'
                            : 'bg-card border border-border/80 text-foreground rounded-bl-xs shadow-xs'
                        }`}
                      >
                        {m.role === 'assistant' ? (
                          <MarkdownMessage content={m.content} />
                        ) : (
                          m.content
                        )}
                      </div>

                      {m.role === 'user' && (
                        <div className="w-6 h-6 rounded-full bg-secondary text-foreground flex items-center justify-center shrink-0 mt-0.5">
                          <User className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex gap-2.5 items-center text-muted-foreground text-xs pt-1">
                      <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      </div>
                      <span className="italic">Coach is analyzing position...</span>
                    </div>
                  )}
                </div>

                {/* Suggested Quick Prompt Chips (Shown when few messages) */}
                {messages.length <= 2 && (
                  <div className="px-3 py-2 bg-muted/40 border-t border-border/40 shrink-0">
                    <p className="text-[11px] font-semibold text-muted-foreground mb-1.5 flex items-center gap-1">
                      <HelpCircle className="w-3 h-3" /> Quick Questions:
                    </p>
                    <div className="flex flex-col gap-1 max-h-24 overflow-y-auto pr-1">
                      {QUICK_PROMPTS.map((prompt, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(prompt)}
                          disabled={isLoading}
                          className="text-left text-[11px] p-1.5 rounded-lg bg-card hover:bg-primary/10 hover:text-primary border border-border/60 transition-colors text-foreground truncate"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input Bar */}
                <div className="p-3 bg-card border-t border-border shrink-0">
                  <div className="flex items-center gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask chess question or advice..."
                      disabled={isLoading}
                      className="text-base sm:text-sm h-10 rounded-xl bg-background"
                    />
                    <Button
                      size="icon"
                      aria-label="Send message"
                      onClick={() => handleSendMessage()}
                      disabled={isLoading || !input.trim()}
                      className="h-10 w-10 shrink-0 rounded-xl"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
