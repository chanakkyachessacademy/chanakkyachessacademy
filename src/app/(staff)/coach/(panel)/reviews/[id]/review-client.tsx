'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {
  ChevronLeft,
  Sparkles,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cpu,
  HelpCircle,
  Copy,
  Check
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { DraftNotice, useDeviceDraft } from '@/components/auth/device-draft'
import { Card, CardContent } from '@/components/ui/card'

const GameViewer = dynamic(() => import('@/components/chess/game-viewer'))

interface ReviewClientProps {
  review: any
  student: any
  game: any
  coach: any
}

export function CoachReviewClient({ review, student, game, coach }: ReviewClientProps) {
  const router = useRouter()

  const [status, setStatus] = useState<'pending' | 'in-review' | 'completed'>(
    review.status || 'in-review'
  )
  const [keyMistakes, setKeyMistakes] = useState<string>(review.keyMistakes || '')
  const [studyPlan, setStudyPlan] = useState<string>(review.studyPlan || '')
  const [annotatedPgn, setAnnotatedPgn] = useState<string>(review.annotatedPgn || '')

  // Extract initial plain text if coachFeedback exists
  const initialFeedbackText =
    review.coachFeedback?.root?.children?.[0]?.children?.[0]?.text ||
    (typeof review.coachFeedback === 'string' ? review.coachFeedback : '')

  const [coachFeedback, setCoachFeedback] = useState<string>(initialFeedbackText)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedPgn, setCopiedPgn] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(Boolean(game?.pgn))
  const [aiDrafting, setAiDrafting] = useState(false)

  const draftValues = { coachFeedback, keyMistakes, studyPlan, annotatedPgn }
  const restoreDraft = (values: typeof draftValues) => {
    setCoachFeedback(values.coachFeedback)
    setKeyMistakes(values.keyMistakes)
    setStudyPlan(values.studyPlan)
    setAnnotatedPgn(values.annotatedPgn)
  }
  const draft = useDeviceDraft(`game-review:${review.id}`, restoreDraft, review.updatedAt)

  const handleAiDraft = async () => {
    if (!game?.pgn) return
    setAiDrafting(true)
    setMessage(null)
    try {
      const res = await fetch('/api/admin/ai/annotate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: game.pgn,
          studentName: student?.name || student?.email || 'Student',
          eventName: game?.title || 'Academy Game Review',
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.annotation) {
        throw new Error(data.error || 'Could not generate AI draft')
      }
      const next = coachFeedback ? `${coachFeedback}\n\n${data.annotation}` : data.annotation
      setCoachFeedback(next)
      draft.save({ ...draftValues, coachFeedback: next })
      setMessage({ type: 'success', text: 'AI tactical draft inserted into feedback.' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Could not draft annotation.' })
    } finally {
      setAiDrafting(false)
    }
  }

  const copyPgn = () => {
    if (game?.pgn) {
      navigator.clipboard.writeText(game.pgn)
      setCopiedPgn(true)
      setTimeout(() => setCopiedPgn(false), 2000)
    }
  }

  const handleSubmit = async (submitStatus: 'in-review' | 'completed') => {
    setSaving(true)
    setMessage(null)

    try {
      const res = await fetch('/routes/game-reviews/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId: review.id,
          expectedVersion: review.updatedAt,
          status: submitStatus,
          coachFeedback,
          keyMistakes,
          studyPlan,
          annotatedPgn,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update review')
      }

      await draft.clear()
      setStatus(submitStatus)
      setMessage({
        type: 'success',
        text:
          submitStatus === 'completed'
            ? 'Review published. Feedback is available on the student dashboard.'
            : 'Review progress saved as In Progress.',
      })
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Error saving review.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <DraftNotice status={draft.status} restore={draft.restoreChanged} discard={() => {
        restoreDraft({ coachFeedback: initialFeedbackText, keyMistakes: review.keyMistakes || '', studyPlan: review.studyPlan || '', annotatedPgn: review.annotatedPgn || '' })
        void draft.clear()
      }} />
      {/* Back link */}
      <Link
        href="/coach/reviews"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Review Queue
      </Link>

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-card border border-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Game Review</span>
            <Badge
              className={`text-[10px] uppercase font-bold ${
                status === 'completed'
                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
              }`}
            >
              {status === 'completed' ? 'Completed' : status === 'pending' ? 'Pending review' : 'In progress'}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold font-heading text-foreground">
            {game?.title || 'Student Submitted Game'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Student: <strong className="text-foreground">{student?.name || student?.email || 'Student'}</strong>{student?.summary && ' · ' + student.summary} ({student?.email || 'N/A'})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {game?.pgn && <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={viewerOpen}
            aria-controls="review-game-viewer"
            onClick={() => setViewerOpen(!viewerOpen)}
            className="rounded-xl border-primary/30 text-xs font-semibold gap-1.5 hover:bg-primary/10"
          >
            <Cpu className="w-3.5 h-3.5 text-primary" />
            {viewerOpen ? 'Hide game viewer' : 'Open game viewer'}
          </Button>}
        </div>
      </div>

      <div id="review-game-viewer" hidden={!viewerOpen}>
        {viewerOpen && <GameViewer game={game} />}
      </div>

      {/* Feedback Alert */}
      {message && (
        <div
          role="status"
          className={`sticky top-16 z-20 bg-card p-4 rounded-xl text-sm flex items-center gap-2.5 font-medium ${
            message.type === 'success'
              ? 'text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
              : 'text-destructive border border-destructive/30'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <p>{message.text}</p>
        </div>
      )}

      {/* 2-Column Review Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" onInput={() => setMessage(null)}>
        {/* Left Column: Game Data & Student Note */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          {/* Student Question Box */}
          {review.requestNote && (
            <Card className="bg-primary/5 border border-primary/20 rounded-2xl shadow-xs">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
                  <HelpCircle className="w-4 h-4" />
                  Student&apos;s Specific Question
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed font-medium">
                  &ldquo;{review.requestNote}&rdquo;
                </p>
              </CardContent>
            </Card>
          )}

          {/* Game PGN Box */}
          <Card className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Game PGN / Move List
                </h3>
                {game?.pgn && (
                  <Button
                    onClick={copyPgn}
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                  >
                    {copiedPgn ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy PGN
                      </>
                    )}
                  </Button>
                )}
              </div>

              {game?.pgn ? (
                <div className="p-3.5 rounded-xl bg-muted/60 border border-border/60 text-xs font-mono text-muted-foreground overflow-y-auto max-h-72 leading-relaxed whitespace-pre-wrap select-all">
                  {game.pgn}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No PGN recorded for this game.</p>
              )}

              <div className="pt-2 flex items-center justify-between text-xs text-muted-foreground border-t border-border/50">
                <span>Result: <strong className="text-foreground">{game?.result || 'Unknown'}</strong></span>
                {game?.timeControl && <span>Time: <strong className="text-foreground">{game.timeControl}</strong></span>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Coach Feedback Form */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="bg-card border border-border rounded-2xl shadow-xs">
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h2 className="text-lg font-bold font-heading text-foreground">
                    Coach analysis &amp; guidance
                  </h2>
                </div>
                {game?.pgn && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAiDraft}
                    disabled={aiDrafting || saving}
                    className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
                  >
                    {aiDrafting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                    )}
                    {aiDrafting ? 'Drafting…' : 'AI Draft Assist'}
                  </Button>
                )}
              </div>

              {/* Detailed Feedback */}
              <div className="space-y-1.5">
                <label htmlFor="review-feedback" className="text-xs font-bold text-foreground">
                  Overall Coach Feedback &amp; Game Summary <span className="text-primary">*</span>
                </label>
                <Textarea
                  id="review-feedback"
                  rows={4}
                  placeholder="Summarize the student's performance. Highlight positive strategic choices and the critical turning point of the game..."
                  value={coachFeedback}
                  onChange={(e) => { setCoachFeedback(e.target.value); draft.save({ ...draftValues, coachFeedback: e.target.value }) }}
                  className="rounded-xl bg-background/80 text-sm leading-relaxed"
                />
              </div>

              {/* Key Mistakes */}
              <div className="space-y-1.5">
                <label htmlFor="review-mistakes" className="text-xs font-bold text-foreground">
                  Key Tactical Mistakes &amp; Blunders
                </label>
                <Textarea
                  id="review-mistakes"
                  rows={3}
                  placeholder="e.g. Move 14... Be6 missed a tactical fork on c7. On Move 22, exchanging queens in an endgame with weak pawns conceded the advantage..."
                  value={keyMistakes}
                  onChange={(e) => { setKeyMistakes(e.target.value); draft.save({ ...draftValues, keyMistakes: e.target.value }) }}
                  className="rounded-xl bg-background/80 text-sm leading-relaxed"
                />
              </div>

              {/* Recommended Study Plan */}
              <div className="space-y-1.5">
                <label htmlFor="review-study-plan" className="text-xs font-bold text-foreground">
                  Recommended Study Plan &amp; Homework
                </label>
                <Textarea
                  id="review-study-plan"
                  rows={3}
                  placeholder="e.g. Practice 20 endgame rook puzzles this week. Review the French Defense Tarrasch Variation in Chapter 3 of the Course..."
                  value={studyPlan}
                  onChange={(e) => { setStudyPlan(e.target.value); draft.save({ ...draftValues, studyPlan: e.target.value }) }}
                  className="rounded-xl bg-background/80 text-sm leading-relaxed"
                />
              </div>

              {/* Annotated PGN (Optional) */}
              <div className="space-y-1.5">
                <label htmlFor="review-pgn" className="text-xs font-bold text-foreground">
                  Annotated PGN with Variations (Optional)
                </label>
                <Textarea
                  id="review-pgn"
                  rows={3}
                  placeholder="1. e4 e5 2. Nf3 Nc6 {Better was Nf6 Petroff}..."
                  value={annotatedPgn}
                  onChange={(e) => { setAnnotatedPgn(e.target.value); draft.save({ ...draftValues, annotatedPgn: e.target.value }) }}
                  className="rounded-xl bg-background/80 text-xs font-mono leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                <Button
                  type="button"
                  onClick={() => handleSubmit('in-review')}
                  disabled={saving}
                  variant="outline"
                  className="w-full sm:w-auto text-xs font-semibold rounded-xl gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  {status === 'pending' ? 'Claim review' : 'Save as In Progress'}
                </Button>

                <Button
                  type="button"
                  onClick={() => handleSubmit('completed')}
                  disabled={saving || !coachFeedback.trim()}
                  className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 font-bold rounded-xl text-xs gap-2 shadow-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Publishing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Publish Review &amp; Notify Student
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
