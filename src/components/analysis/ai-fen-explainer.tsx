'use client'

import React, { useState } from 'react'
import { Sparkles, Bot, Loader2, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isPositionEvaluable } from '@/lib/chess/fen-utils'
import { MarkdownMessage } from '@/components/ai/markdown-message'

interface AiFenExplainerProps {
  fen: string
  orientation?: 'white' | 'black'
}

export default function AiFenExplainer({ fen, orientation = 'white' }: AiFenExplainerProps) {
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const handleAnalyze = async () => {
    const evalCheck = isPositionEvaluable(fen);
    if (!evalCheck.evaluable) {
      setAnalysis(evalCheck.reason || 'Please ensure both White and Black have a king on the board.');
      setIsOpen(true);
      return;
    }

    setIsLoading(true)
    setIsOpen(true)
    try {
      const res = await fetch('/api/ai/analyze-position', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fen, orientation }),
      })
      const data = await res.json()
      if (data.analysis) {
        setAnalysis(data.analysis)
      } else {
        setAnalysis(data.error || 'Failed to evaluate position.')
      }
    } catch (e: any) {
      setAnalysis(`Error analyzing position: ${e.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="border border-border/80 rounded-xl bg-card p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Bot className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-sm text-foreground flex items-center gap-1.5">
              AI Grandmaster Breakdown
              <Sparkles className="w-3.5 h-3.5 text-primary" />
            </h3>
            <p className="text-xs text-muted-foreground">Tactical ideas, strengths, & imbalances</p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={handleAnalyze}
          disabled={isLoading}
          className="gap-1.5 text-xs font-semibold"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Thinking...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Explain Position
            </>
          )}
        </Button>
      </div>

      {isOpen && (
        <div className="pt-2 border-t border-border/60 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Grandmaster Analysis
            </span>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="text-xs leading-relaxed text-foreground/90 bg-muted/40 p-3 rounded-lg border border-border/60 max-h-64 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center gap-2 py-4 justify-center text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>Evaluating position dynamics...</span>
              </div>
            ) : (
              analysis && <MarkdownMessage content={analysis} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
