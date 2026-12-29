'use client'

import React, { useId, useState } from 'react'
import {
  BookOpen,
  Check,
  Copy,
  FileText,
  Loader2,
  Megaphone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { MarkdownMessage } from '@/components/ai/markdown-message'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { cn } from '@/utilities/ui'

type ActiveTab = 'curriculum' | 'student-report' | 'annotate-game' | 'announcement'

export function StaffAiTools({
  title,
  students,
}: {
  title: string
  students: { id: string; name: string }[]
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('curriculum')
  const curriculumId = useId()
  const [copied, setCopied] = useState(false)

  // 1. Curriculum State
  const [currLevel, setCurrLevel] = useState('')
  const [currTopic, setCurrTopic] = useState('')
  const [currWeeks, setCurrWeeks] = useState(4)
  const [currFocus, setCurrFocus] = useState('')
  const [currResult, setCurrResult] = useState('')
  const [currLoading, setCurrLoading] = useState(false)

  // 2. Student Report State
  const [repStudent, setRepStudent] = useState('')
  const [repRating, setRepRating] = useState('')
  const [repStrengths, setRepStrengths] = useState('')
  const [repWeaknesses, setRepWeaknesses] = useState('')
  const [repNotes, setRepNotes] = useState('')
  const [repResult, setRepResult] = useState('')
  const [repLoading, setRepLoading] = useState(false)

  // 3. PGN Annotator State
  const [pgnStudent, setPgnStudent] = useState('')
  const [pgnEvent, setPgnEvent] = useState('')
  const [pgnText, setPgnText] = useState('')
  const [pgnResult, setPgnResult] = useState('')
  const [pgnLoading, setPgnLoading] = useState(false)

  // 4. Announcement State
  const [annType, setAnnType] = useState('Tournament')
  const [annTitle, setAnnTitle] = useState('')
  const [annDetails, setAnnDetails] = useState('')
  const [annDate, setAnnDate] = useState('')
  const [annAudience, setAnnAudience] = useState('')
  const [annResult, setAnnResult] = useState('')
  const [annLoading, setAnnLoading] = useState(false)

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const loadSampleForTab = () => {
    if (activeTab === 'curriculum') {
      setCurrResult('')
      setCurrLevel('Intermediate Tactician (1000 - 1400 Elo)')
      setCurrTopic('Sicilian Defense - Dragon & Najdorf Motifs')
      setCurrWeeks(4)
      setCurrFocus('Pawn breaks, opposite-side castling attacks, and rook lifts.')
    } else if (activeTab === 'student-report') {
      if (!repStudent && students[0]) setRepStudent(students[0].id)
      setRepRating('1350')
      setRepStrengths('Aggressive tactical calculation, fast combination spotting')
      setRepWeaknesses('Rook and pawn endgames, pawn-rush overextensions')
      setRepNotes('Showed strong focus in recent practice rounds.')
    } else if (activeTab === 'annotate-game') {
      setPgnResult('')
      setPgnStudent('Sample player')
      setPgnEvent('Academy Junior Championship')
      setPgnText(
        `[Event "Academy Junior Championship"]\n[White "Student"]\n[Black "Opponent"]\n[Result "1-0"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Be7 8. Qf3 Qc7 9. O-O-O Nbd7 10. g4 b5 11. Bxf6 Nxf6 12. g5 Nd7 13. f5 Bxg5+ 14. Kb1 Ne5 15. Qh5 Qe7 16. fxe6 Bxe6 17. Nxe6 g6 18. Qxg5 fxe6 19. Qxe7+ Kxe7 1-0`,
      )
    } else {
      setAnnType('Tournament')
      setAnnTitle('Annual State Youth Chess Trophy')
      setAnnDetails(
        '5 Rounds Swiss, FIDE rated clocks (15m+10s). Trophies for top 10 and category winners.',
      )
      setAnnDate('Sunday, Next Month (09:00 AM - 04:30 PM)')
      setAnnAudience('Under-10, Under-14 and Open Academy Students')
    }
  }

  const handleGenerateCurriculum = async () => {
    if (!currLevel.trim() || !currTopic.trim() || !Number.isInteger(currWeeks) || currWeeks < 1 || currWeeks > 16) {
      setCurrResult('Enter a target level, topic and a whole number of weeks from 1 to 16.')
      return
    }
    setCurrLoading(true)
    try {
      const res = await fetch('/api/admin/ai/generate-curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: currLevel,
          topic: currTopic,
          weeks: currWeeks,
          focus: currFocus,
        }),
      })
      const data = await res.json()
      setCurrResult(data.curriculum || data.error || 'Failed to generate curriculum.')
    } catch (e: unknown) {
      setCurrResult(`Error: ${e instanceof Error ? e.message : 'Request failed'}`)
    } finally {
      setCurrLoading(false)
    }
  }

  const handleGenerateReport = async () => {
    if (!repStudent) {
      setRepResult('Choose a student for the report.')
      return
    }
    setRepLoading(true)
    try {
      const res = await fetch('/api/admin/ai/student-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: repStudent,
          rating: repRating ? Number(repRating) : undefined,
          strengths: repStrengths,
          weaknesses: repWeaknesses,
          coachNotes: repNotes,
        }),
      })
      const data = await res.json()
      setRepResult(data.report || data.error || 'Failed to generate report.')
    } catch (e: unknown) {
      setRepResult(`Error: ${e instanceof Error ? e.message : 'Request failed'}`)
    } finally {
      setRepLoading(false)
    }
  }

  const handleAnnotateGame = async () => {
    if (!pgnText.trim()) {
      setPgnResult('Enter the game PGN before requesting an annotation.')
      return
    }
    setPgnLoading(true)
    try {
      const res = await fetch('/api/admin/ai/annotate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: pgnText,
          studentName: pgnStudent,
          eventName: pgnEvent,
        }),
      })
      const data = await res.json()
      setPgnResult(data.annotation || data.error || 'Failed to annotate game.')
    } catch (e: unknown) {
      setPgnResult(`Error: ${e instanceof Error ? e.message : 'Request failed'}`)
    } finally {
      setPgnLoading(false)
    }
  }

  const handleDraftAnnouncement = async () => {
    if (!annTitle.trim() || !annDetails.trim() || !annDate.trim() || !annAudience.trim()) {
      setAnnResult('Enter an announcement title, audience, date, and details.')
      return
    }
    setAnnLoading(true)
    try {
      const res = await fetch('/api/admin/ai/draft-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: annType,
          title: annTitle,
          details: annDetails,
          date: annDate,
          audience: annAudience,
        }),
      })
      const data = await res.json()
      setAnnResult(data.announcement || data.error || 'Failed to draft announcement.')
    } catch (e: unknown) {
      setAnnResult(`Error: ${e instanceof Error ? e.message : 'Request failed'}`)
    } finally {
      setAnnLoading(false)
    }
  }

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ElementType }> = [
    { id: 'curriculum', label: 'Course Curriculum Planner', icon: BookOpen },
    { id: 'student-report', label: 'Student Evaluation & Report', icon: FileText },
    { id: 'annotate-game', label: 'PGN Annotator & Auditor', icon: Swords },
    { id: 'announcement', label: 'Tournament Broadcast Drafter', icon: Megaphone },
  ]

  const renderOutputPanel = ({
    heading,
    result,
    loading,
    loadingText,
    emptyText,
    emptyIcon: EmptyIcon,
    onRetry,
    onClear,
  }: {
    heading: string
    result: string
    loading: boolean
    loadingText: string
    emptyText: string
    emptyIcon: React.ElementType
    onRetry: () => void
    onClear: () => void
  }) => (
    <div aria-live="polite" className="flex min-w-0 flex-col rounded-2xl border border-border/80 bg-card p-4 shadow-xs [overflow-wrap:anywhere] sm:p-6 lg:col-span-7 lg:min-h-[460px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {heading}
        </span>
        {result && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRetry}
              disabled={loading}
              className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Regenerate
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-8 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(result)}
              className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
            >
              {copied ? (
                <Check aria-hidden="true" className="size-3.5 text-emerald-500" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
          <Loader2 aria-hidden="true" className="size-8 animate-spin text-primary" />
          <p className="text-sm">{loadingText}</p>
        </div>
      ) : result ? (
        <div className="max-h-[520px] flex-1 overflow-y-auto rounded-xl border border-border/50 bg-muted/20 p-4 text-sm text-foreground/95">
          <MarkdownMessage content={result} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
          <EmptyIcon aria-hidden="true" className="size-10 text-primary/35" />
          <p className="max-w-sm text-sm">{emptyText}</p>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title={title}
        description="Draft structured course syllabi, student progress reports, PGN annotations, and broadcasts."
        badge={
          <Badge className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 py-1 px-3 text-xs text-emerald-600 dark:text-emerald-400">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            Role-Enforced &amp; Audit-Logged
          </Badge>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadSampleForTab}
            disabled={currLoading || pgnLoading}
            className="gap-1.5 rounded-xl text-xs font-semibold"
          >
            <Wand2 aria-hidden="true" className="size-3.5 text-primary" />
            Load Sample
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border/70 pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm',
              activeTab === id
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'border border-border/60 bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: CURRICULUM */}
      {activeTab === 'curriculum' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <fieldset disabled={currLoading} onChange={() => setCurrResult('')} className="min-w-0 space-y-4 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <BookOpen aria-hidden="true" className="size-4 text-primary" />
              Syllabus Generation Parameters
            </h2>

            <div className="space-y-1.5">
              <label htmlFor={`${curriculumId}-level`} className="text-xs font-semibold text-muted-foreground">Target Level</label>
              <Input
                id={`${curriculumId}-level`}
                value={currLevel}
                onChange={(e) => setCurrLevel(e.target.value)}
                placeholder="e.g. Intermediate (1200-1400 Elo)"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${curriculumId}-topic`} className="text-xs font-semibold text-muted-foreground">Core Chess Topic</label>
              <Input
                id={`${curriculumId}-topic`}
                value={currTopic}
                onChange={(e) => setCurrTopic(e.target.value)}
                placeholder="e.g. King & Pawn Endgames"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${curriculumId}-weeks`} className="text-xs font-semibold text-muted-foreground">
                Duration (Weeks)
              </label>
              <Input
                id={`${curriculumId}-weeks`}
                type="number"
                value={currWeeks}
                onChange={(e) => setCurrWeeks(Number(e.target.value))}
                min={1}
                max={16}
                className="rounded-xl font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${curriculumId}-focus`} className="text-xs font-semibold text-muted-foreground">
                Pedagogical Focus
              </label>
              <Textarea
                id={`${curriculumId}-focus`}
                rows={3}
                value={currFocus}
                onChange={(e) => setCurrFocus(e.target.value)}
                placeholder="Key concepts, homework focus, tactical drills..."
                className="rounded-xl"
              />
            </div>

            <Button
              onClick={handleGenerateCurriculum}
              disabled={currLoading}
              className="w-full gap-2 rounded-xl font-semibold"
            >
              {currLoading ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Sparkles aria-hidden="true" className="size-4" />
              )}
              Generate Structured Course
            </Button>
          </fieldset>

          {renderOutputPanel({
            heading: 'Generated Syllabus & Lesson Modules',
            result: currResult,
            loading: currLoading,
            loadingText: 'Formulating syllabus & lesson modules...',
            emptyText:
              'Enter target level and topic (or click "Load Sample") to formulate a structured course.',
            emptyIcon: BookOpen,
            onRetry: handleGenerateCurriculum,
            onClear: () => setCurrResult(''),
          })}
        </div>
      )}

      {/* TAB 2: STUDENT REPORT */}
      {activeTab === 'student-report' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-6 shadow-xs lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <FileText aria-hidden="true" className="size-4 text-primary" />
              Student Evaluation Details
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-report-student"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Student
                </label>
                <select
                  id="ai-report-student"
                  className="h-10 w-full rounded-xl border border-input bg-background px-2.5 text-sm"
                  value={repStudent}
                  onChange={(event) => setRepStudent(event.target.value)}
                >
                  <option value="">
                    {students.length ? 'Choose a student' : 'No students available'}
                  </option>
                  {students.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Elo Rating</label>
                <Input
                  value={repRating}
                  onChange={(e) => setRepRating(e.target.value)}
                  placeholder="e.g. 1350"
                  className="rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Observed Strengths
              </label>
              <Textarea
                rows={2}
                value={repStrengths}
                onChange={(e) => setRepStrengths(e.target.value)}
                placeholder="e.g. Tactical vision, attacking initiative..."
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Areas for Improvement
              </label>
              <Textarea
                rows={2}
                value={repWeaknesses}
                onChange={(e) => setRepWeaknesses(e.target.value)}
                placeholder="e.g. Rook endgames, prophylaxis..."
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Coach Direct Notes
              </label>
              <Textarea
                rows={2}
                value={repNotes}
                onChange={(e) => setRepNotes(e.target.value)}
                placeholder="Personal observations during training..."
                className="rounded-xl"
              />
            </div>

            <Button
              onClick={handleGenerateReport}
              disabled={repLoading}
              className="w-full gap-2 rounded-xl font-semibold"
            >
              {repLoading ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Sparkles aria-hidden="true" className="size-4" />
              )}
              Draft Official Parent Report
            </Button>
          </div>

          {renderOutputPanel({
            heading: 'Official Student Progress Evaluation',
            result: repResult,
            loading: repLoading,
            loadingText: 'Synthesizing evaluation metrics & study recommendations...',
            emptyText:
              'Select a student and add observations to draft a guardian progress report.',
            emptyIcon: FileText,
            onRetry: handleGenerateReport,
            onClear: () => setRepResult(''),
          })}
        </div>
      )}

      {/* TAB 3: PGN ANNOTATOR */}
      {activeTab === 'annotate-game' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <fieldset disabled={pgnLoading} onChange={() => setPgnResult('')} className="min-w-0 space-y-4 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Swords aria-hidden="true" className="size-4 text-primary" />
              Game PGN &amp; Event Details
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="ai-player" className="text-xs font-semibold text-muted-foreground">Student Name</label>
                <Input
                  id="ai-player"
                  value={pgnStudent}
                  onChange={(e) => setPgnStudent(e.target.value)}
                  placeholder="Student name"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ai-event" className="text-xs font-semibold text-muted-foreground">
                  Tournament / Event
                </label>
                <Input
                  id="ai-event"
                  value={pgnEvent}
                  onChange={(e) => setPgnEvent(e.target.value)}
                  placeholder="Event name"
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-game-pgn"
                className="text-xs font-semibold text-muted-foreground"
              >
                Game PGN Text
              </label>
              <Textarea
                id="ai-game-pgn"
                rows={10}
                value={pgnText}
                onChange={(e) => setPgnText(e.target.value)}
                placeholder="Paste PGN moves here (e.g. 1. e4 c5 2. Nf3...)"
                className="rounded-xl font-mono text-xs"
              />
            </div>

            <Button
              onClick={handleAnnotateGame}
              disabled={pgnLoading}
              className="w-full gap-2 rounded-xl font-semibold"
            >
              {pgnLoading ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Sparkles aria-hidden="true" className="size-4" />
              )}
              Annotate &amp; Audit Game
            </Button>
          </fieldset>

          {renderOutputPanel({
            heading: 'Game notes for coach review',
            result: pgnResult,
            loading: pgnLoading,
            loadingText: 'Auditing turning points, missed combinations, and blunders...',
            emptyText: 'Paste a student PGN (or click "Load Sample") to generate annotations.',
            emptyIcon: Swords,
            onRetry: handleAnnotateGame,
            onClear: () => setPgnResult(''),
          })}
        </div>
      )}

      {/* TAB 4: ANNOUNCEMENTS */}
      {activeTab === 'announcement' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-6 shadow-xs lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Megaphone aria-hidden="true" className="size-4 text-primary" />
              Event &amp; Broadcast Details
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Type</label>
                <Input
                  value={annType}
                  onChange={(e) => setAnnType(e.target.value)}
                  placeholder="Tournament / Camp"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-announcement-audience"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Target Audience
                </label>
                <Input
                  id="ai-announcement-audience"
                  value={annAudience}
                  onChange={(e) => setAnnAudience(e.target.value)}
                  placeholder="e.g. Under-14 & Open batches"
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-announcement-title"
                className="text-xs font-semibold text-muted-foreground"
              >
                Announcement Title
              </label>
              <Input
                id="ai-announcement-title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. Academy Rapid Trophy 2026"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-announcement-date"
                className="text-xs font-semibold text-muted-foreground"
              >
                Date / Schedule
              </label>
              <Input
                id="ai-announcement-date"
                value={annDate}
                onChange={(e) => setAnnDate(e.target.value)}
                placeholder="e.g. Sunday, 9:00 AM - 4:30 PM IST"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-announcement-details"
                className="text-xs font-semibold text-muted-foreground"
              >
                Key Details &amp; Registration Instructions
              </label>
              <Textarea
                id="ai-announcement-details"
                rows={3}
                value={annDetails}
                onChange={(e) => setAnnDetails(e.target.value)}
                placeholder="Format, time control, prizes, registration deadline..."
                className="rounded-xl"
              />
            </div>

            <Button
              onClick={handleDraftAnnouncement}
              disabled={annLoading}
              className="w-full gap-2 rounded-xl font-semibold"
            >
              {annLoading ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Sparkles aria-hidden="true" className="size-4" />
              )}
              Draft WhatsApp &amp; Email Broadcast
            </Button>
          </div>

          {renderOutputPanel({
            heading: 'Formatted Broadcast Announcement',
            result: annResult,
            loading: annLoading,
            loadingText: 'Drafting WhatsApp & Email versions...',
            emptyText:
              'Fill in event details (or click "Load Sample") to prepare ready-to-send broadcasts.',
            emptyIcon: Megaphone,
            onRetry: handleDraftAnnouncement,
            onClear: () => setAnnResult(''),
          })}
        </div>
      )}
    </div>
  )
}
