import { academyConfig } from '@/config/academy.config'
import { getDailyDummyPuzzle } from '@/lib/dummy-puzzles'

export interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: string | number | null
  method: string
  params?: any
}

export interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: string | number | null
  result?: any
  error?: {
    code: number
    message: string
    data?: any
  }
}

export const MCP_SERVER_INFO = {
  name: 'maheswaran-chess-academy-mcp',
  version: '1.0.0',
  description: `Model Context Protocol (MCP) server for ${academyConfig.name} platform tools and resources.`,
}

export const MCP_TOOLS = [
  {
    name: 'get_daily_puzzle',
    description: "Fetches today's tactical chess puzzle with FEN position, who to move, title, rating difficulty, and solution moves.",
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: 'explain_fen_position',
    description: 'Analyzes any chess position FEN using Grandmaster coaching logic. Assesses king safety, piece activity, tactical themes, and candidate moves.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        fen: {
          type: 'string',
          description: 'Standard Forsyth-Edwards Notation (FEN) string of the position.',
        },
        side: {
          type: 'string',
          enum: ['white', 'black'],
          description: 'Side to evaluate the position for (default white).',
        },
      },
      required: ['fen'],
    },
  },
  {
    name: 'get_student_leaderboard',
    description: 'Retrieves the academy student leaderboard for solved tactical puzzles and attendance.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of leaders to return (default 10).',
        },
      },
    },
  },
  {
    name: 'search_courses',
    description: 'Searches academy chess courses, syllabus modules, and lesson curriculums by keyword (e.g. tactics, openings, endgame).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: 'Keyword to search for in course titles or descriptions.',
        },
      },
    },
  },
  {
    name: 'get_upcoming_tournaments',
    description: 'Fetches upcoming competitive tournaments, student leagues, and blitz arena events.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: 'ask_grandmaster_coach',
    description: `Asks ${academyConfig.coach.title} ${academyConfig.coach.name} at ${academyConfig.name} a chess coaching question on behalf of a student. Provides opening recommendations, calculation advice, or tournament preparation.`,
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        question: {
          type: 'string',
          description: 'The student question or topic (e.g., How to counter the London System?).',
        },
        fen: {
          type: 'string',
          description: 'Optional FEN position relevant to the question.',
        },
      },
      required: ['question'],
    },
  },
]

export const MCP_RESOURCES = [
  {
    uri: 'chess://academy/profile',
    name: 'Academy Overview & Credentials',
    description: `Official background of ${academyConfig.name}, founder credentials, ratings, and contact info.`,
    mimeType: 'application/json',
  },
  {
    uri: 'chess://curriculum/stages',
    name: 'Grandmaster 4-Stage Learning Roadmap',
    description: 'Comprehensive 4-stage training curriculum from Beginner Foundations to FIDE Tournament Elite.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'chess://academy/fair-play',
    name: 'Fair Play & Sportsmanship Rules',
    description: 'Academy policies regarding tournament ethics and external engine assistance.',
    mimeType: 'text/markdown',
  },
]

export const MCP_PROMPTS = [
  {
    name: 'tactical-puzzle-drill',
    description: 'Generates a guided chess calculation drill prompt for an academy student.',
    arguments: [
      { name: 'studentRating', description: 'Approximate student Elo rating (e.g. 1200)', required: false },
    ],
  },
  {
    name: 'game-postmortem',
    description: 'Structured prompt to review and critique a student PGN game post-tournament.',
    arguments: [
      { name: 'pgn', description: 'Complete PGN notation of the game', required: true },
    ],
  },
]

/**
 * Handles incoming JSON-RPC 2.0 MCP requests and executes the corresponding tools, resources, or prompts.
 */
export async function handleMcpRequest(req: JsonRpcRequest): Promise<JsonRpcResponse> {
  const id = req.id !== undefined ? req.id : null

  try {
    switch (req.method) {
      // 1. Initialize
      case 'initialize': {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {},
              resources: {},
              prompts: {},
            },
            serverInfo: MCP_SERVER_INFO,
          },
        }
      }

      case 'notifications/initialized': {
        return { jsonrpc: '2.0', id, result: {} }
      }

      // 2. Tools
      case 'tools/list': {
        return {
          jsonrpc: '2.0',
          id,
          result: { tools: MCP_TOOLS },
        }
      }

      case 'tools/call': {
        const { name, arguments: args = {} } = req.params || {}
        const tool = MCP_TOOLS.find(item => item.name === name)
        if (tool) {
          const props: Record<string, {type: string; enum?: string[]}> = Object.fromEntries(Object.entries(tool.inputSchema.properties).filter(([,value]) => value !== undefined))
          const valid = args && typeof args === 'object' && !Array.isArray(args) &&
            (tool.inputSchema.required || []).every(field => Object.prototype.hasOwnProperty.call(args, field)) &&
            Object.entries(args).every(([field, value]) => {
              if (!Object.prototype.hasOwnProperty.call(props, field)) return false
              const rule = props[field]
              return typeof value === rule.type && (!rule.enum || rule.enum.includes(String(value)))
            })
          if (!valid) return { jsonrpc: '2.0', id, error: {code: -32602, message: 'Arguments do not match the published tool schema'} }
        }
        const toolResult = await executeMcpTool(name, args)
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: typeof toolResult === 'string' ? toolResult : JSON.stringify(toolResult, null, 2),
              },
            ],
          },
        }
      }

      // 3. Resources
      case 'resources/list': {
        return {
          jsonrpc: '2.0',
          id,
          result: { resources: MCP_RESOURCES },
        }
      }

      case 'resources/read': {
        const uri = req.params?.uri
        const resourceContent = await getMcpResourceContent(uri)
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: uri.endsWith('.json') ? 'application/json' : 'text/markdown',
                text: resourceContent,
              },
            ],
          },
        }
      }

      // 4. Prompts
      case 'prompts/list': {
        return {
          jsonrpc: '2.0',
          id,
          result: { prompts: MCP_PROMPTS },
        }
      }

      case 'prompts/get': {
        const { name, arguments: args = {} } = req.params || {}
        const promptTemplate = getMcpPromptTemplate(name, args)
        return {
          jsonrpc: '2.0',
          id,
          result: promptTemplate,
        }
      }

      default: {
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: `Method '${req.method}' not found. Supported methods: initialize, tools/list, tools/call, resources/list, resources/read, prompts/list, prompts/get`,
          },
        }
      }
    }
  } catch (err: any) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32000,
        message: err.message || 'Internal MCP Server Error',
      },
    }
  }
}

/**
 * Executes a requested MCP tool using Payload CMS database or AI engine.
 */
async function executeMcpTool(name: string, args: any): Promise<any> {
  // The stdio initialization and discovery requests don't require a database.
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  switch (name) {
    case 'get_daily_puzzle': {
      const endOfToday = new Date()
      endOfToday.setHours(23, 59, 59, 999)
      const { docs } = await payload.find({
        collection: 'daily-puzzles',
        sort: '-puzzleDate',
        where: { puzzleDate: { less_than_equal: endOfToday.toISOString() } },
        limit: 1,
      })
      if (!docs || docs.length === 0) {
        const fallback = getDailyDummyPuzzle()
        return {
          message: 'No daily puzzle found in database.',
          sampleFen: fallback.fen,
          whoToMove: fallback.whoToMove,
        }
      }
      const p = docs[0]
      return {
        id: p.id,
        title: p.title,
        puzzleDate: p.puzzleDate,
        fen: p.fen,
        rating: p.rating,
        solutionPgn: p.solutionPgn,
        whoToMove: p.whoToMove,
        difficulty: p.difficulty,
        theme: p.theme,
        solutionExplanation: p.solutionExplanation,
      }
    }

    case 'explain_fen_position': {
      const { fen, side = 'white' } = args
      if (!fen) throw new Error('Argument "fen" is required.')
      const { explainPositionAI } = await import('@/lib/ai/ai-service')
      const analysis = await explainPositionAI({
        fen,
        orientation: side === 'black' ? 'black' : 'white',
      })
      return {
        fen,
        orientation: side,
        grandmasterAnalysis: analysis,
      }
    }

    case 'get_student_leaderboard': {
      const limit = Math.min(Number(args.limit) || 10, 50)
      const { docs: attempts } = await payload.find({
        collection: 'puzzle-attempts',
        where: { solved: { equals: true } },
        depth: 1,
        limit: 250,
      })

      const userStats: Record<string, { name: string; solved: number; lastRating: number }> = {}
      for (const a of attempts) {
        const u = a.user as any
        if (!u?.id) continue
        if (!userStats[u.id]) {
          userStats[u.id] = { name: u.name || u.email || 'Student', solved: 0, lastRating: 0 }
        }
        userStats[u.id].solved += 1
        if (a.ratingAfter) userStats[u.id].lastRating = a.ratingAfter
      }

      const leaders = Object.values(userStats)
        .sort((a, b) => b.solved - a.solved)
        .slice(0, limit)

      return {
        totalSolvedRecorded: attempts.length,
        topStudents: leaders,
      }
    }

    case 'search_courses': {
      const query = (args.query || '').toLowerCase()
      const { docs: courses } = await payload.find({
        collection: 'courses',
        where: { isPublished: { equals: true } },
        depth: 1,
        limit: 20,
      })

      const filtered = query
        ? courses.filter(
            (c: any) =>
              c.title?.toLowerCase().includes(query) ||
              c.description?.toLowerCase().includes(query) ||
              c.level?.toLowerCase().includes(query),
          )
        : courses

      return filtered.map((c: any) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        level: c.level,
        description: c.description,
        modulesCount: c.modules?.length || 0,
      }))
    }

    case 'get_upcoming_tournaments': {
      const { docs: tournaments } = await payload.find({
        collection: 'tournaments',
        sort: '-startDate',
        limit: 10,
      })
      return tournaments.map((t: any) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        startDate: t.startDate,
        endDate: t.endDate,
        category: t.category,
        location: t.location,
        description: t.description,
      }))
    }

    case 'ask_grandmaster_coach': {
      const { question, fen } = args
      if (!question) throw new Error('Argument "question" is required.')
      const { chatWithCoachAI } = await import('@/lib/ai/ai-service')
      const reply = await chatWithCoachAI({
        messages: [
          {
            role: 'user',
            content: fen ? `Current board FEN: ${fen}\n\nQuestion: ${question}` : question,
          },
        ],
      })
      return {
        coach: `${academyConfig.coach.title} ${academyConfig.coach.name}`,
        question,
        advice: reply,
      }
    }

    default:
      throw new Error(`Unknown tool name: ${name}`)
  }
}

/**
 * Returns static or dynamic resource content for MCP resources.
 */
async function getMcpResourceContent(uri: string): Promise<string> {
  switch (uri) {
    case 'chess://academy/profile': {
      return JSON.stringify(
        {
          name: academyConfig.name,
          shortName: academyConfig.shortName,
          tagline: academyConfig.tagline,
          coach: academyConfig.coach,
          stats: academyConfig.stats,
          rating: academyConfig.rating,
          contact: academyConfig.contact,
        },
        null,
        2,
      )
    }

    case 'chess://curriculum/stages': {
      return `
# ${academyConfig.name} - 4-Stage Progressive Curriculum

### Stage 1: Beginner Foundations (Unrated → 1000 Elo)
- Piece movements, coordinates, relative values
- King safety, castling rules, elementary checkmates (Ladder, Queen & King)
- Center control and basic opening development

### Stage 2: Intermediate Tactician (1000 → 1400 Elo)
- Combinations: Forks, pins, skewers, discovered checks, deflections
- Pawn structures: Passed pawns, doubled pawns, isolated queen pawns
- Elementary King and Pawn endgames (opposition, square rule)

### Stage 3: Advanced Strategist (1400 → 1800 Elo)
- Positional prophylaxis: anticipating opponent counterplay
- Outposts, open files, piece exchanges, Bishop pair advantage
- Theoretical Rook endgames (Lucena & Philidor techniques)

### Stage 4: Tournament Elite (1800 → 2200+ FIDE)
- Personalized opening repertoire and deep novelty preparation
- Complex calculation pruning and candidate move evaluations
- Tournament stamina, clock discipline, and psychological resilience
`
    }

    case 'chess://academy/fair-play': {
      return `
# Academy Fair Play & Sportsmanship Guidelines
- Students must play all rated matches without external engine assistance (Stockfish, Chessbase, etc.).
- Friendly sparring and analysis sessions are encouraged to use Stockfish 17 for debriefing AFTER the game concludes.
- Always shake hands (or send 'Good Luck / Good Game') before and after competitive rounds.
`
    }

    default:
      throw new Error(`Resource '${uri}' not found.`)
  }
}

/**
 * Prepares a prompt template for MCP clients.
 */
function getMcpPromptTemplate(name: string, args: Record<string, any>) {
  switch (name) {
    case 'tactical-puzzle-drill': {
      const rating = args.studentRating || '1200'
      return {
        description: `Tactical puzzle session for a student rated ~${rating} Elo`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Act as ${academyConfig.coach.title} ${academyConfig.coach.name} at ${academyConfig.name}. I am a chess student rated around ${rating} Elo. Please present me with a challenging tactical scenario. Ask me to identify candidate moves, calculation branches, and explain the key motif without immediately revealing the checkmate or win.`,
            },
          },
        ],
      }
    }

    case 'game-postmortem': {
      const pgn = args.pgn || ''
      return {
        description: 'Post-game debrief and tactical audit for a student game',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Please review my tournament chess game in detail:
PGN:
${pgn}

Analyze:
1. Opening accuracy and center control.
2. The critical tactical turning points (mistakes or missed opportunities).
3. Endgame execution and what I must practice for my next match.`,
            },
          },
        ],
      }
    }

    default:
      throw new Error(`Prompt '${name}' not found.`)
  }
}
