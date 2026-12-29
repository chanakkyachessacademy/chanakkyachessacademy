import { requestGemini } from './gemini-request'
import { pawnCourse, positionNotes } from './board-lessons'
import { analyzeBoard } from './stockfish'
import { APIError, getPayload } from 'payload'
import { Chess } from 'chess.js'
import italianOpenings from './italian-openings.json'
import configPromise from '@payload-config'
import type { AiSetting } from '@/payload-types'
import { academyConfig } from '@/config/academy.config'

export interface AIMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ResolvedAISettings {
  enabled: boolean
  provider: 'gemini' | 'openai' | 'groq' | 'openrouter' | 'anthropic'
  apiKey: string
  model: string
  coachPersona: string
  customSystemPrompt: string
  features: {
    puzzleHints: boolean
    positionAnalysis: boolean
    studentChatBot: boolean
  }
  dailyStudentRequestLimit: number
}

/**
 * Retrieves the active AI settings from Payload CMS Global (ai-settings),
 * with fallback to process.env environment variables if unset.
 */
async function getActiveAISettings(): Promise<ResolvedAISettings> {
  let dbSettings: Partial<AiSetting> | null = null

  try {
    const payload = await getPayload({ config: configPromise })
    dbSettings = await payload.findGlobal({
      slug: 'ai-settings',
      overrideAccess: true, // Internal server read
      select: { enabled: true, provider: true, model: true, coachPersona: true, customSystemPrompt: true, features: true, dailyStudentRequestLimit: true },
    })
  } catch (error) {
    console.warn('[AI Service] Failed to load ai-settings from DB, using env fallback:', error)
  }

  // Determine provider and fallback API key
  let provider: ResolvedAISettings['provider'] = (dbSettings?.provider as any) || 'gemini'
  if (!dbSettings?.provider) {
    if (process.env.OPENAI_API_KEY) provider = 'openai'
    else if (process.env.GROQ_API_KEY) provider = 'groq'
    else if (process.env.ANTHROPIC_API_KEY) provider = 'anthropic'
    else provider = 'gemini'
  }

  const providerKeys = {
    gemini: process.env.GEMINI_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    groq: process.env.GROQ_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
  }
  const apiKey = process.env.NODE_ENV === 'development' && process.env.QA_OFFLINE_AI === '1'
    ? ''
    : providerKeys[provider] || (provider === (process.env.AI_API_PROVIDER || 'gemini') ? process.env.AI_API_KEY : '') || ''

  // Model fallback
  let defaultModel = 'gemini-3.5-flash-lite'
  if (provider === 'openai') defaultModel = 'gpt-4o-mini'
  else if (provider === 'groq') defaultModel = 'llama-3.3-70b-versatile'
  else if (provider === 'openrouter') defaultModel = 'meta-llama/llama-3.3-70b-instruct:free'
  else if (provider === 'anthropic') defaultModel = 'claude-3-5-haiku-20241022'

  const model = dbSettings?.model?.trim() || defaultModel

  return {
    enabled: dbSettings?.enabled !== false,
    provider,
    apiKey,
    model,
    coachPersona: dbSettings?.coachPersona || 'grandmaster_maheswaran',
    customSystemPrompt:
      dbSettings?.customSystemPrompt ||
      `You are ${academyConfig.coach.title} ${academyConfig.coach.name}, chess coach at ${academyConfig.name}. Answer only the asked question directly and concisely without greetings, filler, or unsolicited quizzes.`,
    features: {
      puzzleHints: dbSettings?.features?.puzzleHints !== false,
      positionAnalysis: dbSettings?.features?.positionAnalysis !== false,
      studentChatBot: dbSettings?.features?.studentChatBot !== false,
    },
    dailyStudentRequestLimit: dbSettings?.dailyStudentRequestLimit || 50,
  }
}

/**
 * Universal LLM caller supporting Google Gemini, OpenAI-compatible APIs (Groq, OpenRouter), and Anthropic.
 */
export async function callAIModel(params: {
  systemPrompt?: string
  messages: AIMessage[]
  temperature?: number
  maxTokens?: number
  overrideSettings?: Partial<ResolvedAISettings>
}): Promise<{ text: string; provider: string; model: string }> {
  const settings = { ...(await getActiveAISettings()), ...(params.overrideSettings || {}) }

  if (!settings.enabled) {
    throw new Error('AI Coaching ecosystem is currently disabled by administrator.')
  }

  if (process.env.QA_LOCAL_AI === '1' && process.env.QA_OFFLINE_AI !== '1') {
    const db = new URL(process.env.DATABASE_URL || '')
    const site = new URL(process.env.NEXT_PUBLIC_SERVER_URL || '')
    const local = (host:string) => ['localhost','127.0.0.1','[::1]'].includes(host)
    if (process.env.QA_DISPOSABLE_DATA !== '1' || !local(site.hostname) || !local(db.hostname) ||
        db.protocol !== 'mongodb:' || !/^\/chess_qa_[a-z0-9_]+$/.test(db.pathname)) {
      throw new APIError('The local test model requires a disposable loopback site and database.',503)
    }
    const res = await fetch('http://127.0.0.1:18081/v1/chat/completions', {
      method:'POST', headers:{'content-type':'application/json'}, redirect:'error',
      body:JSON.stringify({messages:[{role:'system',content:params.systemPrompt || settings.customSystemPrompt}, ...params.messages],
        max_tokens:params.maxTokens ?? 800}), signal:AbortSignal.timeout(180000),
    })
    if (!res.ok) throw new APIError('Local test model is unavailable.',503)
    const result = await res.json()
    const text = result.choices?.[0]?.message?.content
    if (typeof text !== 'string' || !text.trim() || typeof result.model !== 'string') throw new APIError('Empty test model response.',502)
    return {text:text.trim(),provider:'local-test',model:result.model}
  }

  if (!settings.apiKey) {
    // If no key is set yet, provide an encouraging mock coaching response rather than crashing
    return {
      text:
        `Live AI coaching is unavailable. For this position, start with king safety, active pieces and undefended targets. ` +
        `Always calculate candidate moves (Checks, Captures, Threats) before committing!`,
      provider: 'mock-offline',
      model: 'demo-mode',
    }
  }

  const { provider, apiKey, model } = settings
  const systemPrompt = params.systemPrompt || settings.customSystemPrompt
  const temperature = params.temperature ?? 0.7
  const maxTokens = params.maxTokens ?? 800

  // 1. Google Gemini Provider
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent`

    const contents = params.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

    const body: Record<string, any> = {
      contents,
      generationConfig: {
        temperature,
        // Gemini can spend output tokens on reasoning before emitting visible text.
        maxOutputTokens: maxTokens + 4096,
      },
    }

    if (systemPrompt) {
      body.systemInstruction = {
        parts: [{ text: systemPrompt }],
      }
    }

    const request = () => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(75000),
    })
    const res = await requestGemini(request)
    if (!res.ok) throw new APIError('Gemini API Error (' + res.status + ')', [429, 503].includes(res.status) ? res.status : 502)

    const data = await res.json()
    const candidate = data?.candidates?.[0]
    const text = (candidate?.content?.parts ?? [])
      .filter((part: { thought?: boolean; text?: string }) => !part.thought && typeof part.text === 'string')
      .map((part: { text: string }) => part.text)
      .join('')
    if (!text.trim() || candidate.finishReason !== 'STOP') {
      throw new APIError('Gemini did not return a complete answer.', 502)
    }
    return { text: text.trim(), provider, model }
  }

  // 2. OpenAI / Groq / OpenRouter (OpenAI-compatible endpoints)
  if (provider === 'openai' || provider === 'groq' || provider === 'openrouter') {
    let endpoint = 'https://api.openai.com/v1/chat/completions'
    if (provider === 'groq') endpoint = 'https://api.groq.com/openai/v1/chat/completions'
    if (provider === 'openrouter') endpoint = 'https://openrouter.ai/api/v1/chat/completions'

    const openAiMessages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      ...params.messages.map((m) => ({ role: m.role, content: m.content })),
    ]

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    }

    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_SERVER_URL || academyConfig.contact.website
      headers['X-Title'] = academyConfig.name
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: openAiMessages,
        temperature,
        max_tokens: maxTokens,
      }),
    })

    if (!res.ok) {
      throw new Error(`${provider.toUpperCase()} API Error (${res.status})`)
    }

    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content || ''
    return { text: text.trim(), provider, model }
  }

  // 3. Anthropic Claude Provider
  if (provider === 'anthropic') {
    const endpoint = 'https://api.anthropic.com/v1/messages'

    const anthropicMessages = params.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }))

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        messages: anthropicMessages,
        temperature,
        max_tokens: maxTokens,
      }),
    })

    if (!res.ok) {
      throw new Error(`Anthropic API Error (${res.status})`)
    }

    const data = await res.json()
    const text = data?.content?.[0]?.text || ''
    return { text: text.trim(), provider, model }
  }

  throw new Error(`Unsupported AI provider: ${provider}`)
}

/**
 * Generates an educational hint for a tactical puzzle without revealing the full answer.
 */
export async function getAIPuzzleHint(params: {
  fen: string
  whoToMove: 'white' | 'black'
  solutionPgn: string
  hintsUsed: number
  title?: string
  difficulty?: string
}): Promise<string> {
  const settings = await getActiveAISettings()
  if (!settings.features.puzzleHints) {
    throw new Error('AI Puzzle Hints are disabled in settings.')
  }

  const position = new Chess(params.fen)
  const san = params.solutionPgn.replace(/\d+\.{1,3}/g,' ').trim().split(/\s+/)[0]
  const first = position.moves({verbose:true}).find(move => move.san === san)
  const pieceNames = {p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}
  const tacticalCue = first
    ? 'Look for a candidate ' + pieceNames[first.piece] + ' move. Compare the threats it creates with the opponent’s strongest reply.'
    : 'Check for undefended pieces and forcing replies before choosing your move.'
  if (first) {
    const after = new Chess(position.fen())
    after.move(first.san)
    const targets = after.board().flat().filter(piece =>
      piece && piece.color !== first.color && after.attackers(piece.square, first.color).includes(first.to))
    const undefended = targets.find(piece => piece && piece.type !== 'p' && !position.attackers(piece.square,piece.color).length)
    const weakPawn = targets.find(piece => piece && piece.type === 'p' && position.attackers(piece.square,piece.color).length === 1)
    if (undefended && weakPawn) {
      const clue = 'Look for a double attack on the ' + pieceNames[undefended.type] + ' on ' + undefended.square +
        ' and the pawn on ' + weakPawn.square + '.'
      return (await guidedExercise(clue,['Find one move that threatens both targets.', 'Count the defenders before calculating your move.'])).text
    }
  }
  const prompt = `
A chess student is solving today's tactical puzzle at the academy.
Puzzle Title: "${params.title || 'Daily Tactical Challenge'}"
Turn to Move: ${params.whoToMove === 'white' ? 'White to move' : 'Black to move'}
Current Board FEN: ${params.fen}
Verified coaching cue: ${tacticalCue}
Hints already requested by student: ${params.hintsUsed}

Task:
Write only the one hint appropriate for this request. Never name a move or invent a variation.
- Level 1 hint (hintsUsed === 0): Identify candidate motifs (e.g., look for undefended pieces, pinned pawns, open files, or king vulnerability).
- Level 2 hint (hintsUsed > 0): Guide them toward the attacking piece or critical target square without explicitly spelling out the exact SAN move notation.
- Maximum 3 sentences. Be punchy and energetic like a Grandmaster coach watching over their shoulder!
`

  const result = await callAIModel({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    maxTokens: 220,
  })

  if (first && result.text.includes(first.san)) return tacticalCue
  return result.text
}

// A model chooses the learning exercise. Board facts and engine lines stay verbatim.
async function guidedExercise(notes: string, exercises: string[]) {
  try {
    const result = await callAIModel({
      systemPrompt: 'Choose one follow-up exercise for a chess lesson. Return only its numeric label. No explanation.',
      messages: [{role:'user', content: [
        notes,
        ...exercises.map((exercise, index) => index + ': ' + exercise),
        'Reply with one number only: ' + exercises.map((_, index) => index).join(' or ') + '.',
      ].join('\n')}],
      maxTokens: 50,
    })
    if (result.provider === 'mock-offline') return result
    // Some models echo the chosen exercise instead of its index.
    const choice = result.text.trim().split(/\r?\n/, 1)[0].trim()
    const selected = /^\d+$/.test(choice)
      ? exercises[Number(choice)]
      : exercises.find(exercise => exercise === choice)
    const practice = selected
      ? 'Practice: ' + selected
      : 'Practice (default exercise, AI selection unclear): ' + exercises[0]
    return {...result, text: notes + '\n' + practice}
  } catch (error) {
    if (!(error instanceof APIError && [429, 503].includes(error.status) && error.message === 'Gemini API Error (' + error.status + ')') &&
        !(error instanceof Error && error.name === 'TimeoutError')) throw error
    return {
      text: notes + '\nPractice: ' + exercises[0] + '\nAI provider unavailable. Showing the locally verified lesson.',
      provider: 'verified-local', model: 'board-analysis',
    }
  }
}

/**
 * Explains a FEN position in human-readable Grandmaster terms.
 */
export async function explainPositionAI(params: {
  fen: string
  orientation?: 'white' | 'black'
  context?: string
}): Promise<string> {
  const settings = await getActiveAISettings()
  if (!settings.features.positionAnalysis) {
    throw new Error('AI Position Analysis is disabled in settings.')
  }

  return (await guidedExercise(await positionNotes(params.fen), [
    'Replay the candidate line and identify which squares each move controls.',
    'Compare the king positions before and after the candidate line.',
  ])).text
}

/**
 * Handles conversational coaching with students.
 */
export async function chatWithCoachAI(params: {
  messages: AIMessage[]
  studentName?: string
  studentRating?: number
}): Promise<string> {
  const settings = await getActiveAISettings()
  if (!settings.features.studentChatBot) {
    throw new Error('AI Coach Chat is disabled in settings.')
  }

  // Opening names and PGNs from lichess-org/chess-openings (CC0), revision
  // 48a8c0e733facfdc9a3723fe882e51ec28014074. Match a specific named variation.
  const question = params.messages.filter(message=>message.role==='user').at(-1)?.content.toLowerCase() || ''
  const reference = italianOpenings.filter(line => {
    const variation = line.name.split(/[:,]/).at(-1)?.trim().toLowerCase()
    return variation && question.includes(variation)
  }).sort((a,b)=>b.name.length-a.name.length)[0]
  let openingContext = ''
  if (reference) {
    const moves = reference.pgn.replace(/\d+\.\s*/g,'').split(' ')
    const prefix = moves.slice(0,-2).join(' ')
    const siblings = italianOpenings.filter(line=>line.name!==reference.name && line.pgn.replace(/\d+\.\s*/g,'').startsWith(prefix + ' '))
      .sort((a,b)=>a.pgn.length-b.pgn.length).slice(0,3)
    openingContext = 'Use the following published opening lines as your factual source. Quote the moves exactly. Explain where Black can deviate before the sacrifice.\n' +
      [reference,...siblings].map(line=>line.name+' — '+line.pgn).join('\n')
  }
  if (reference && /counter|defen[ds]|avoid/i.test(question)) {
    const game = new Chess()
    game.loadPgn(reference.pgn)
    const moves = game.history({verbose:true})
    if (moves.length >= 3) {
      // Compare Black's choice before the final White move, at Black's turn.
      const decision = moves.slice(0,-1).reverse().find(move => move.color === 'b')
      if (decision) {
        const engine = await analyzeBoard(decision.before)
        const notes = reference.name + ': ' + reference.pgn + '\nBefore ' + decision.san +
          ', Black can choose the Stockfish continuation: ' + engine.line + ' (depth 12; ' + engine.score + ' from Black’s perspective).'
        return (await guidedExercise(notes,['Replay both continuations and compare the threats to f7.', 'Identify the first move where the two continuations differ.'])).text
      }
    }
  }
  const chatRules =
    'Answer ONLY the asked question directly. No greeting, intro, academy pitch, sign-off, or unsolicited quiz/challenge. Use concise Markdown bullets (~80-150 words max unless more detail is asked).'
  const systemParts = [settings.customSystemPrompt, chatRules]
  if (params.studentRating) systemParts.push(`Student rating: ~${params.studentRating} Elo.`)
  if (openingContext) systemParts.push(openingContext)

  const result = await callAIModel({
    systemPrompt: systemParts.join('\n'),
    messages: params.messages,
    temperature: 0.4,
    maxTokens: 280,
  })

  return result.text
}

/**
 * =========================================================================
 * ADMIN & COACH ONLY AI SERVICES
 * =========================================================================
 */

/**
 * Generates an end-to-end structured academy training curriculum.
 */
export async function generateCurriculumAI(params: {
  level: string
  topic: string
  weeks?: number
  targetRating?: string
  focus?: string
}) {
  if (/pawn endgames?|king (?:and|&) pawn endings?/i.test(params.topic) && (params.weeks ?? 4) === 4) {
    const result = await guidedExercise(await pawnCourse(), ['Record one annotated practice game per week.', 'Repeat each drill with a training partner.'])
    if (result.provider === 'mock-offline') throw new APIError('A coaching model is required to generate a curriculum.',503)
    return result
  }
  const prompt = `
You are creating a comprehensive, professional chess course curriculum for ${academyConfig.name}.
Curriculum Parameters:
- Target Student Level: ${params.level}
- Target Rating Range: ${params.targetRating || 'Calibrated to level'}
- Core Topic: ${params.topic}
- Course Duration: ${params.weeks || 4} Weeks
- Specific Pedagogical Focus: ${params.focus || 'Tactical calculation and practical endgame play'}

Please generate a detailed, structured curriculum including:
Use explicit headings Week 1 through Week ${params.weeks || 4}. Give each week a concrete drill and homework. Keep each week concise.
1. 🎯 **Course Overview & Learning Objectives** (What the student will master by the end)
2. 📅 **Week-by-Week Syllabus Breakdown**:
   - For each week: Title, 3-4 Key Concepts, Theoretical Opening/Endgame positions (with suggested FEN patterns)
3. ♟️ **Practical Training Drills & Homework Exercises**
4. 🏆 **Milestone Assessment Criteria** for moving to the next level
`

  const result = await callAIModel({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.6,
    maxTokens: 1200,
  })

  if (result.provider === 'mock-offline') throw new APIError('A coaching model is required to generate a curriculum.',503)
  return result
}

/**
 * Generates a formal, encouraging coach evaluation report for a student and their parents.
 */
export async function generateStudentProgressReportAI(params: {
  studentName: string
  rating?: number
  attendanceCount?: number
  solvedPuzzles?: number
  strengths?: string
  weaknesses?: string
  coachNotes?: string
}) {
  const prompt = `
Generate a formal, encouraging Student Progress & Performance Evaluation Report for parents from ${academyConfig.name}.
Student Details:
- Name: ${params.studentName}
- Current Rating: ${params.rating ? `${params.rating} Elo` : 'Unrated / Club Beginner'}
- Classes Attended: ${params.attendanceCount ?? 'Consistent'} sessions
- Tactical Puzzles Solved: ${params.solvedPuzzles ?? 'Regular practice'}
- Student Strengths: ${params.strengths || 'Strong fighting spirit, aggressive attacking vision'}
- Areas for Improvement: ${params.weaknesses || 'King safety calculation in time pressure, rook endgames'}
- Coach Direct Observations: ${params.coachNotes || 'Demonstrating rapid improvement in batch sparrings'}

Structure the evaluation report cleanly:
1. 🏅 **Executive Performance Summary & Overall Grade** (A+, A, B+)
2. 🧠 **Calculation & Tactical Vision Assessment**
3. 🛡️ **Opening Repertoire & Strategic Maturity**
4. ⏱️ **Tournament Temperament & Clock Discipline**
5. 🎯 **Prescribed Homework & 30-Day Growth Goals**
6. ✍️ **Official Coach Endorsement Signature** (${academyConfig.coach.title} ${academyConfig.coach.name})
`

  const result = await callAIModel({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    maxTokens: 1000,
  })

  return result
}

/**
 * Generates in-depth Grandmaster commentary and tactical auditing for a student PGN.
 */
export async function annotateGameAI(params: {
  pgn: string
  studentName?: string
  eventName?: string
  coachFocus?: string
}) {
  const game = new Chess()
  try { game.loadPgn(params.pgn) } catch { throw new APIError('The PGN could not be replayed.',400) }
  const moves = game.history()
  if (!moves.length) throw new APIError('Supply a PGN with at least one move.',400)
  if (moves.length <= 40) {
    const notes = []
    for (const move of game.history({verbose:true})) {
      const before = new Chess(move.before)
      const after = new Chess(move.after)
      const mate = !after.isCheckmate() && before.moves().find(san => san.endsWith('#'))
      const targets = after.board().flat().filter(piece => piece && piece.color !== move.color && after.attackers(piece.square, move.color).includes(move.to))
      let observation = 'Moved from ' + move.from + ' to ' + move.to + '.'
      if (targets.length) observation += ' Attacks ' + targets.map(piece => piece!.square).join(', ') + '.'
      if (mate) {
        const engine = await analyzeBoard(move.before)
        observation += ' Missed mate in one: ' + mate + '. Stockfish: ' + engine.line + ' (' + engine.score + ').'
      }
      notes.push(move.before.split(' ')[5] + (move.color === 'w' ? '. ' : '... ') + move.san + ' — ' + observation)
    }
    const result = await guidedExercise(notes.join('\n'), ['Replay the attacks and look for forcing replies.', 'Explain how each move changes the threats.'])
    if (result.provider === 'mock-offline') throw new APIError('A coaching model is required to annotate a game.',503)
    return result
  }
  const prompt = `
You are the Chief FIDE Coach at ${academyConfig.name}. Review and annotate this student chess game:
Student Name: ${params.studentName || 'Academy Student'}
Tournament / Event: ${params.eventName || 'Academy Sparring Match'}
Focus Area: ${params.coachFocus || 'Blunder detection, opening accuracy, critical turning points'}

Game PGN:
${params.pgn}

Replayed moves in order: ${moves.join(' ')}
Annotate only the moves actually played. Quote their SAN and explain their effect. For short fragments, stop at the final supplied move and omit endgame speculation.
Provide a concise coaching review:
1. 🏁 **Game Classification & Opening Assessment** (ECO, novelty evaluation, center battle)
2. ⚡ **Critical Turning Points & Tactical Blunders** (Highlight exact move numbers with better candidate variations)
3. 🧭 **Positional & Endgame Decisions**
4. 💡 **Key Takeaways for Next Tournament Match**
`

  const result = await callAIModel({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    maxTokens: 1100,
  })

  if (result.provider === 'mock-offline') throw new APIError('A coaching model is required to annotate a game.',503)
  return result
}

/**
 * Drafts high-converting tournament announcements and schedule updates.
 */
export async function draftAnnouncementAI(params: {
  type: string
  title: string
  details?: string
  date?: string
  audience?: string
}) {
  // Keep event facts verbatim in both formats, even when the model paraphrases.
  const audience = params.audience?.trim() || 'All academy students and parents'
  const prompt = `Write two short openings for a ${params.type} notice from ${academyConfig.name}.
Event: ${params.title}
Readers: ${audience}
Write one friendly WhatsApp sentence, then one formal email sentence on a separate line.
Return only those two sentences. Omit labels, greetings, dates, links, prices and logistics.`
  const result = await callAIModel({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.6,
    maxTokens: 160,
  })

  const [short, formal] = result.text.split(/\r?\n/).map(line =>
    line.replace(/^\s*(?:\d+[.)]\s*)?(?:WhatsApp|Email)?\s*:?\s*/i, '').trim(),
  ).filter(Boolean)
  const facts = [`For ${audience}`, params.date?.trim(), params.details?.trim()]
    .filter(Boolean).join('\n\n')
  const text = [
    '## WhatsApp',
    `📣 **${params.title}**`,
    short,
    facts,
    '## Email',
    `**Subject** — ${params.title}`,
    formal || short,
    facts,
    `${academyConfig.coach.title} ${academyConfig.coach.name}  \n${academyConfig.name}`,
  ].filter(Boolean).join('\n\n')

  return { ...result, text }
}

