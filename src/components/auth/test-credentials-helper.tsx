'use client'

import React, { useState } from 'react'
import { Copy, Check, UserCheck, Shield, GraduationCap, UserX, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'

import { localTestPersonas, type LocalTestPersona } from '@/lib/qa-personas'

export interface TestPersona extends LocalTestPersona {
  icon: React.ComponentType<{ className?: string }>
}
const icons = { student: GraduationCap, coach: UserCheck, admin: Shield, free: UserX }
export const TEST_PERSONAS: TestPersona[] = localTestPersonas.map(persona => ({
  ...persona, icon: icons[persona.role],
}))

interface TestCredentialsHelperProps {
  onSelectPersona?: (persona: { email: string; password: string; name: string }) => void
}

export function TestCredentialsHelper({ onSelectPersona }: TestCredentialsHelperProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const copyToClipboard = (text: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => {
      setCopiedKey(null)
    }, 2000)
  }

  return (
    <div className="w-full mt-4 rounded-2xl border border-border/80 bg-card/70 backdrop-blur-md overflow-hidden shadow-xs transition-all">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3.5 text-left hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-xs font-bold text-foreground">
            Demo Accounts &amp; Copyable Credentials
          </span>
          <span className="text-[10px] bg-primary/10 text-primary font-semibold px-2 py-0.5 rounded-full border border-primary/20">
            Click to Copy or Fill
          </span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {isOpen && (
        <div className="p-3 pt-0 border-t border-border/40 space-y-2.5">
          <p className="text-[11px] text-muted-foreground pt-2">
            Click any field to copy it directly, or click <strong>Fill Form</strong> to populate inputs immediately.
          </p>

          <div className="grid grid-cols-1 gap-2">
            {TEST_PERSONAS.map((p) => {
              const Icon = p.icon
              const emailKey = `${p.role}-email`
              const passKey = `${p.role}-pass`
              const nameKey = `${p.role}-name`

              return (
                <div
                  key={p.role}
                  className="p-3 rounded-xl bg-background/70 border border-border/70 hover:border-primary/40 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-primary" />
                      <span className="text-xs font-bold text-foreground">{p.title}</span>
                      <span className="text-[10px] text-muted-foreground">({p.name})</span>
                    </div>
                    {onSelectPersona && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onSelectPersona({ email: p.email, password: p.password, name: p.name })}
                        className="h-6 text-[10px] px-2 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-bold"
                      >
                        Fill Form
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-xs">
                    {/* Copyable Name */}
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(p.name, nameKey, e)}
                      title="Click to copy name"
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted border border-border/60 transition-colors group text-left"
                    >
                      <div className="min-w-0 pr-1">
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold block">Name</span>
                        <span className="font-mono text-[11px] text-foreground truncate block">{p.name}</span>
                      </div>
                      {copiedKey === nameKey ? (
                        <Check className="w-3 h-3 text-green-500 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground/60 group-hover:text-foreground shrink-0" />
                      )}
                    </button>

                    {/* Copyable Email */}
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(p.email, emailKey, e)}
                      title="Click to copy email"
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted border border-border/60 transition-colors group text-left"
                    >
                      <div className="min-w-0 pr-1">
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold block">Email</span>
                        <span className="font-mono text-[11px] text-foreground truncate block">{p.email}</span>
                      </div>
                      {copiedKey === emailKey ? (
                        <Check className="w-3 h-3 text-green-500 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground/60 group-hover:text-foreground shrink-0" />
                      )}
                    </button>

                    {/* Copyable Password */}
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(p.password, passKey, e)}
                      title="Click to copy password"
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted border border-border/60 transition-colors group text-left"
                    >
                      <div className="min-w-0 pr-1">
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold block">Password</span>
                        <span className="font-mono text-[11px] text-foreground truncate block">{p.password}</span>
                      </div>
                      {copiedKey === passKey ? (
                        <Check className="w-3 h-3 text-green-500 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground/60 group-hover:text-foreground shrink-0" />
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
