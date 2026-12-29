import type { Payload, PayloadRequest } from 'payload'
import fs from 'fs'
import path from 'path'
import { academyConfig } from '@/config/academy.config'

export const REALISTIC_VIDEO_CLASSES = [
  // OPENINGS
  {
    title: 'Mastering the Italian Game: Giuoco Piano & Evans Gambit',
    description: 'Learn fundamental opening principles, quick development, and aggressive pawn center strikes in the Italian Game with FM Maheswaran.',
    youtubeUrl: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w',
    difficulty: 'beginner' as const,
    category: 'opening' as const,
    duration: 32,
    isPremium: false,
    order: 1,
    isPublished: true,
  },
  {
    title: 'The Sicilian Defense Repertoire: Dragon & Najdorf Motifs',
    description: 'A complete tactical guide for fighting Black against 1.e4. Learn how to counter White kingside attacks and counterstrike on the c-file.',
    youtubeUrl: 'https://www.youtube.com/watch?v=JuLYgClRe-Q',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w',
    difficulty: 'intermediate' as const,
    category: 'opening' as const,
    duration: 48,
    isPremium: true,
    order: 2,
    isPublished: true,
  },
  {
    title: 'Cracking the French Defense: Winawer & Advance Variations',
    description: 'How to dismantle the stubborn pawn chain of the French Defense using active piece play, c3-d4 center control, and f4-f5 pawn breaks.',
    youtubeUrl: 'https://www.youtube.com/watch?v=lEKwdDwnE90',
    difficulty: 'intermediate' as const,
    category: 'opening' as const,
    duration: 38,
    isPremium: false,
    order: 3,
    isPublished: true,
  },
  {
    title: 'Queen’s Gambit Decoded: Carlsbad Structure & Minority Attack',
    description: 'Grandmaster-level strategic guide on creating decisive queenside weaknesses in the Exchange Queen’s Gambit Declined.',
    youtubeUrl: 'https://www.youtube.com/watch?v=mfLWVoXogKo',
    difficulty: 'advanced' as const,
    category: 'opening' as const,
    duration: 52,
    isPremium: true,
    order: 4,
    isPublished: true,
  },

  // TACTICS
  {
    title: 'Tactical Motifs 101: Forks, Pins, Skewers & Double Attacks',
    description: 'Train your brain to recognize instantaneous tactical geometry and win material in under 3 moves.',
    youtubeUrl: 'https://www.youtube.com/watch?v=Xtty2zk3n9o',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=Xtty2zk3n9o',
    difficulty: 'beginner' as const,
    category: 'tactics' as const,
    duration: 26,
    isPremium: false,
    order: 5,
    isPublished: true,
  },
  {
    title: 'The Classic Greek Gift Sacrifice (Bxh7+) Masterclass',
    description: 'Calculations, defensive resources, and exact checkmate patterns when sacrificing the Bishop against the castled King.',
    youtubeUrl: 'https://www.youtube.com/watch?v=yB7BmQ92kME',
    difficulty: 'intermediate' as const,
    category: 'tactics' as const,
    duration: 42,
    isPremium: true,
    order: 6,
    isPublished: true,
  },
  {
    title: 'Deflection, Decoy & Clearance Sacrifices in King Attacks',
    description: 'Advanced tactical calculation drills forcing opponent pieces off critical defensive squares.',
    youtubeUrl: 'https://www.youtube.com/watch?v=eq7Cyw6TOj0',
    difficulty: 'advanced' as const,
    category: 'tactics' as const,
    duration: 46,
    isPremium: true,
    order: 7,
    isPublished: true,
  },

  // MIDDLEGAME
  {
    title: 'Pawn Storms & Opposite-Side Castling Attacks',
    description: 'When both players castle on opposite wings, speed is everything. Learn how to open lines before your opponent does.',
    youtubeUrl: 'https://www.youtube.com/watch?v=LzvVKh7C3gs',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=Xtty2zk3n9o',
    difficulty: 'intermediate' as const,
    category: 'middlegame' as const,
    duration: 40,
    isPremium: false,
    order: 8,
    isPublished: true,
  },
  {
    title: 'Outposts, Open Files, and the 7th Rank Invasion',
    description: 'Dominate the board by anchoring Knights on undefendable outpost holes and swinging heavy rooks into the enemy camp.',
    youtubeUrl: 'https://www.youtube.com/watch?v=UOM88zZLL9A',
    difficulty: 'intermediate' as const,
    category: 'middlegame' as const,
    duration: 35,
    isPremium: true,
    order: 9,
    isPublished: true,
  },

  // STRATEGY
  {
    title: 'Prophylaxis: Thinking Like World Champion Anatoly Karpov',
    description: 'How to spot your opponent’s plans 3 moves before they execute them, suffocating their counterplay completely.',
    youtubeUrl: 'https://www.youtube.com/watch?v=GIQx0UFTjPA',
    difficulty: 'advanced' as const,
    category: 'strategy' as const,
    duration: 54,
    isPremium: true,
    order: 10,
    isPublished: true,
  },
  {
    title: 'Good Bishop vs Bad Bishop: Minor Piece Domination',
    description: 'Recognizing static pawn weaknesses to transform your bishop into a sniper while trapping the enemy piece behind friendly pawns.',
    youtubeUrl: 'https://www.youtube.com/watch?v=v3XPmRIbono',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=Xtty2zk3n9o',
    difficulty: 'intermediate' as const,
    category: 'strategy' as const,
    duration: 30,
    isPremium: false,
    order: 11,
    isPublished: true,
  },

  // ENDGAME
  {
    title: 'Fundamental King and Pawn Endgames: The Square Rule & Opposition',
    description: 'The definitive foundation of all endgames. Master direct opposition, distant opposition, and triangulation.',
    youtubeUrl: 'https://www.youtube.com/watch?v=p4nPEpXldAM',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=p4nPEpXldAM',
    difficulty: 'beginner' as const,
    category: 'endgame' as const,
    duration: 34,
    isPremium: false,
    order: 12,
    isPublished: true,
  },
  {
    title: 'Essential Rook Endgames: The Lucena Position & Philidor Defense',
    description: 'Rook endgames occur in 50% of tournament games. Learn the building-a-bridge technique and passive rook drawing setups.',
    youtubeUrl: 'https://www.youtube.com/watch?v=yrdgbB_dhg0',
    difficulty: 'intermediate' as const,
    category: 'endgame' as const,
    duration: 45,
    isPremium: true,
    order: 13,
    isPublished: true,
  },
  {
    title: 'Knight & Bishop Endgames: Winning with Opposite-Colored Pawns',
    description: 'Complex master-level endgame conversions in unequal material and fortress penetration.',
    youtubeUrl: 'https://www.youtube.com/watch?v=rnm7yXtx6yw',
    difficulty: 'advanced' as const,
    category: 'endgame' as const,
    duration: 48,
    isPremium: true,
    order: 14,
    isPublished: true,
  },

  // ANALYSIS
  {
    title: 'Deep Analysis: Garry Kasparov’s Immortal Game vs Veselin Topalov',
    description: 'Move-by-move grandmaster analysis of the greatest attacking chess masterpiece in modern history (Wijk aan Zee 1999).',
    youtubeUrl: 'https://www.youtube.com/watch?v=3V5rVj4KwWk',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=3V5rVj4KwWk',
    difficulty: 'advanced' as const,
    category: 'analysis' as const,
    duration: 55,
    isPremium: true,
    order: 15,
    isPublished: true,
  },
  {
    title: 'Bobby Fischer’s Game of the Century: Tactical Genius at Age 13',
    description: 'Relive Fischer’s legendary Queen sacrifice against Donald Byrne and learn how to coordinate every piece for maximum destruction.',
    youtubeUrl: 'https://www.youtube.com/watch?v=bNmyRpC0QEE',
    previewYoutubeUrl: 'https://www.youtube.com/watch?v=bNmyRpC0QEE',
    difficulty: 'intermediate' as const,
    category: 'analysis' as const,
    duration: 38,
    isPremium: false,
    order: 16,
    isPublished: true,
  },
]

export async function seedChessData({
  payload,
  req,
  defaultMediaId,
}: {
  payload: Payload
  req?: PayloadRequest
  defaultMediaId?: string
}): Promise<void> {
  payload.logger.info('♟️ Starting Comprehensive Realistic Chess Academy Seeding...')

  // ====================================================
  // 1. SEED USERS
  // ====================================================
  payload.logger.info('👤 [1/13] Seeding Realistic Academy Users...')
  const usersToSeed = [
    {
      email: 'admin@maduraichess.com',
      password: 'ChessAdmin@2026',
      name: 'Director Nagarajan P',
      roles: ['admin'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'admin@maheswaranchess.com',
      password: 'ChessAdmin@2026',
      name: 'Director Maheswaran',
      roles: ['admin'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'coach.maheswaran@chess.com',
      password: 'CoachFide@2026',
      name: 'Coach FM Maheswaran',
      roles: ['coach'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'arjun.kumar@gmail.com',
      password: 'Student@2026',
      name: 'Arjun Kumar',
      roles: ['user'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'priya.sharma@gmail.com',
      password: 'Student@2026',
      name: 'Priya Sharma',
      roles: ['user'],
      plan: 'intermediate',
      isPremium: true,
    },
    {
      email: 'rahul.nair@gmail.com',
      password: 'Student@2026',
      name: 'Rahul Nair',
      roles: ['user'],
      plan: 'intermediate',
      isPremium: true,
    },
    {
      email: 'rohit.verma@gmail.com',
      password: 'Student@2026',
      name: 'Rohit Verma',
      roles: ['user'],
      plan: 'none',
      isPremium: false,
    },
  ]

  const userDocs: Record<string, any> = {}

  for (const u of usersToSeed) {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: u.email } },
      limit: 1,
      req,
    })

    if (existing.docs.length > 0) {
      const updated = await payload.update({
        collection: 'users',
        id: existing.docs[0].id,
        data: {
          name: u.name,
          roles: u.roles as any,
          plan: u.plan as any,
          isPremium: u.isPremium,
        },
        context: { isSeeding: true, skipPrivilegeCheck: true },
        req,
      })
      userDocs[u.email] = updated
    } else {
      const created = await payload.create({
        collection: 'users',
        data: {
          email: u.email,
          password: u.password,
          name: u.name,
          roles: u.roles as any,
          plan: u.plan as any,
          isPremium: u.isPremium,
        },
        context: { isSeeding: true, skipPrivilegeCheck: true },
        req,
      })
      userDocs[u.email] = created
    }
  }

  const coachUser = userDocs['coach.maheswaran@chess.com'] || userDocs['admin@maduraichess.com']
  const arjunUser = userDocs['arjun.kumar@gmail.com']
  const priyaUser = userDocs['priya.sharma@gmail.com']
  const rohitUser = userDocs['rohit.verma@gmail.com']

  // ====================================================
  // 2. SEED BATCHES
  // ====================================================
  payload.logger.info('🏫 [2/13] Seeding Academy Batches...')
  const existingBatches = await payload.find({ collection: 'batches', limit: 1, req })
  let tacticalBatch: any
  let foundationBatch: any

  if (existingBatches.totalDocs === 0) {
    tacticalBatch = await payload.create({
      collection: 'batches',
      data: {
        name: 'Weekend Tactical Mastery',
        level: 'intermediate',
        scheduleDays: ['saturday', 'sunday'],
        timing: '10:00 AM - 11:30 AM',
        coaches: [coachUser.id],
        students: [arjunUser.id, priyaUser.id],
        isActive: true,
      },
      req,
    })
    foundationBatch = await payload.create({
      collection: 'batches',
      data: {
        name: 'Pawn to King Foundations',
        level: 'beginner',
        scheduleDays: ['monday', 'wednesday'],
        timing: '05:00 PM - 06:30 PM',
        coaches: [coachUser.id],
        students: [rohitUser.id],
        isActive: true,
      },
      req,
    })
  } else {
    tacticalBatch = existingBatches.docs[0]
  }

  // ====================================================
  // 3. SEED ATTENDANCE SESSIONS & RECORDS
  // ====================================================
  payload.logger.info('📋 [3/13] Seeding Attendance Records...')
  const existingRecords = await payload.find({ collection: 'attendance-records', limit: 10, req })

  if (existingRecords.totalDocs < 6 && tacticalBatch) {
    const topics = [
      'Sicilian Dragon: Yugoslav Attack Dynamics',
      'Rook & Pawn Endgames: Lucena & Philidor Principles',
      'Tactical Motifs: Double Attacks and Deflections',
    ]

    for (let i = 0; i < topics.length; i++) {
      const sessionDate = new Date(Date.now() - (i + 1) * 3 * 86400000).toISOString()
      const session = await payload.create({
        collection: 'attendance-sessions',
        data: {
          sessionDate,
          batch: tacticalBatch.id,
          coach: coachUser.id,
          topic: topics[i],
          notes: `High student engagement covering ${topics[i]}. Solved 12 tactical drills.`,
        },
        req,
      })

      await payload.create({
        collection: 'attendance-records',
        data: {
          session: session.id,
          student: arjunUser.id,
          batch: tacticalBatch.id,
          sessionDate,
          status: 'present',
          remarks: 'Excellent calculation during tactical test',
        },
        req,
      })

      await payload.create({
        collection: 'attendance-records',
        data: {
          session: session.id,
          student: priyaUser.id,
          batch: tacticalBatch.id,
          sessionDate,
          status: 'present',
          remarks: 'Good positional understanding',
        },
        req,
      })
    }
  }

  // ====================================================
  // 4. SEED VIDEO CLASSES
  // ====================================================
  payload.logger.info('🎬 [4/13] Seeding Realistic Video Classes...')
  const videoIds: string[] = []
  const existingVideos = await payload.find({ collection: 'video-classes', limit: 100, req })

  for (const v of REALISTIC_VIDEO_CLASSES) {
    const match = existingVideos.docs.find(
      (doc: any) => doc.title.toLowerCase() === v.title.toLowerCase() || doc.order === v.order,
    )

    if (match) {
      await payload.update({
        collection: 'video-classes',
        id: match.id,
        data: v,
        req,
      })
      videoIds.push(match.id)
    } else {
      const created = await payload.create({
        collection: 'video-classes',
        data: v,
        req,
      })
      videoIds.push(created.id)
    }
  }

  // ====================================================
  // 5. SEED COURSES
  // ====================================================
  payload.logger.info('📚 [5/13] Seeding Curriculum Courses...')
  const existingCourses = await payload.find({ collection: 'courses', limit: 1, req })

  if (existingCourses.totalDocs === 0 && videoIds.length >= 3) {
    await payload.create({
      collection: 'courses',
      data: {
        title: 'Complete Tactical Mastery: From 1200 to 1800',
        slug: 'complete-tactical-mastery',
        level: 'intermediate',
        isPremium: true,
        estimatedHours: 12,
        isPublished: true,
        order: 1,
        modules: [
          {
            moduleTitle: 'Module 1: Razor-Sharp Openings',
            moduleDescription: 'Learn attacking setups that punish suboptimal opponent play.',
            lessons: [videoIds[0]],
          },
          {
            moduleTitle: 'Module 2: Tactical Calculation in Action',
            moduleDescription: 'Double attacks, forks, pins, and deflective sacrifices.',
            lessons: [videoIds[2]],
          },
          {
            moduleTitle: 'Module 3: Converting into the Endgame',
            moduleDescription: 'Technique to convert piece and pawn advantages flawlessly.',
            lessons: [videoIds[1]],
          },
        ],
      },
      req,
    })

    await payload.create({
      collection: 'courses',
      data: {
        title: 'Foundations of Chess: Pawn to King',
        slug: 'foundations-of-chess',
        level: 'beginner',
        isPremium: false,
        estimatedHours: 6,
        isPublished: true,
        order: 2,
        modules: [
          {
            moduleTitle: 'Module 1: Tactical Vision & Motifs',
            moduleDescription: 'Fundamental forks, skewers, and knight attacks.',
            lessons: [videoIds[2]],
          },
          {
            moduleTitle: 'Module 2: Basic Checkmates & Endgames',
            moduleDescription: 'Essential checkmating patterns with Queen, Rook, and Pawns.',
            lessons: [videoIds[1]],
          },
        ],
      },
      req,
    })
  }

  // ====================================================
  // 6. SEED STUDENT PROGRESS
  // ====================================================
  payload.logger.info('📈 [6/13] Seeding Student Video Progress...')
  const existingProgress = await payload.find({
    collection: 'progress',
    limit: 5,
    req,
  })

  if (existingProgress.totalDocs < 2 && videoIds.length >= 2) {
    if (existingProgress.totalDocs === 0) {
      await payload.create({
        collection: 'progress',
        data: {
          user: arjunUser.id,
          videoClass: videoIds[0],
          watchPercent: 100,
          completedAt: new Date().toISOString(),
          notes: 'Brilliant breakdown of the g4 pawn push in the Yugoslav Attack.',
        },
        req,
      })
    }
    await payload.create({
      collection: 'progress',
      data: {
        user: priyaUser.id,
        videoClass: videoIds[1],
        watchPercent: 85,
        completedAt: new Date().toISOString(),
        notes: 'Need to review king triangulation rule again.',
      },
      req,
    })
  }

  // ====================================================
  // 7. SEED DAILY PUZZLES
  // ====================================================
  payload.logger.info('🧩 [7/13] Seeding Daily Tactical Puzzles...')
  const puzzles = [
    {
      title: 'Fork Trick in the Italian Game',
      puzzleDate: new Date().toISOString(),
      fen: 'r1bqk2r/pppp1ppp/2n5/4p3/2B1n3/2P2N2/PPP2PPP/R1BQK2R w KQkq - 0 6',
      whoToMove: 'white',
      difficulty: 'beginner',
      theme: 'fork',
      rating: 1350,
      solutionPgn: '1. Qd5 Nd6 2. Bb3',
      solutionExplanation: 'Queen creates a double attack on the f7 checkmate square and the e4 knight.',
    },
    {
      title: 'The Queen Sacrifice Mating Net',
      puzzleDate: new Date(Date.now() - 86400000).toISOString(),
      fen: 'r1b2rk1/pp3ppp/2n5/3p4/2B1N3/5Q2/PPP2PPP/R3K2R w KQ - 0 12',
      whoToMove: 'white',
      difficulty: 'intermediate',
      theme: 'mating-net',
      rating: 1550,
      solutionPgn: '1. Bxd5 Ne5 2. Qxf7+',
      solutionExplanation: 'Decisive tactical breakthrough exposing the opponent back rank.',
    },
    {
      title: 'Back-Rank Deflection',
      puzzleDate: new Date(Date.now() - 2 * 86400000).toISOString(),
      fen: '3r2k1/5ppp/8/8/8/8/4QPPP/6K1 w - - 0 1',
      whoToMove: 'white',
      difficulty: 'beginner',
      theme: 'back-rank-mate',
      rating: 1400,
      solutionPgn: '1. Qe7 Rf8',
      solutionExplanation: 'Attacking the rook while threatening back rank checkmate.',
    },
    {
      title: 'Knight Fork on c7',
      puzzleDate: new Date(Date.now() - 3 * 86400000).toISOString(),
      fen: 'r1bqk1nr/pppp1ppp/2n5/4p3/1b2P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 2 4',
      whoToMove: 'white',
      difficulty: 'beginner',
      theme: 'fork',
      rating: 1280,
      solutionPgn: '1. Nd5 Ba5 2. b4 Bb6',
      solutionExplanation: 'White activates the knight and gains tempo.',
    },
    {
      title: 'Double Rook Smothered Mate',
      puzzleDate: new Date(Date.now() - 4 * 86400000).toISOString(),
      fen: '6k1/5ppp/8/8/8/8/1R3PPP/1R4K1 w - - 0 1',
      whoToMove: 'white',
      difficulty: 'intermediate',
      theme: 'back-rank-mate',
      rating: 1480,
      solutionPgn: '1. Rb8#',
      solutionExplanation: 'Coordinated rooks control the back rank.',
    },
  ]

  let firstPuzzleDoc: any
  for (const p of puzzles) {
    const existing = await payload.find({
      collection: 'daily-puzzles',
      where: { title: { equals: p.title } },
      limit: 1,
      req,
    })

    if (existing.totalDocs === 0) {
      const created = await payload.create({
        collection: 'daily-puzzles',
        data: p as any,
        req,
      })
      if (!firstPuzzleDoc) firstPuzzleDoc = created
    } else {
      if (!firstPuzzleDoc) firstPuzzleDoc = existing.docs[0]
    }
  }

  // ====================================================
  // 8. SEED PUZZLE ATTEMPTS FOR LEADERBOARD
  // ====================================================
  payload.logger.info('🏆 [8/13] Seeding Leaderboard Puzzle Attempts...')
  const existingAttempts = await payload.find({ collection: 'puzzle-attempts', limit: 1, req })

  if (existingAttempts.totalDocs === 0 && firstPuzzleDoc) {
    const studentSolves = [
      { user: arjunUser.id, count: 18, baseRating: 1720 },
      { user: priyaUser.id, count: 14, baseRating: 1640 },
      { user: rohitUser.id, count: 8, baseRating: 1390 },
    ]

    for (const s of studentSolves) {
      for (let i = 0; i < s.count; i++) {
        await payload.create({
          collection: 'puzzle-attempts',
          data: {
            user: s.user,
            puzzle: firstPuzzleDoc.id,
            solved: true,
            timeMs: 12000 + i * 1500,
            ratingBefore: s.baseRating - 10,
            ratingAfter: s.baseRating + i * 2,
            ratingChange: 12,
          },
          req,
        })
      }
    }
  }

  // ====================================================
  // 9. SEED TOURNAMENTS
  // ====================================================
  payload.logger.info('🏟️ [9/13] Seeding Tournaments...')
  const existingTournaments = await payload.find({ collection: 'tournaments', limit: 1, req })
  let tataSteelDoc: any
  let academyCupDoc: any

  if (existingTournaments.totalDocs === 0) {
    tataSteelDoc = await payload.create({
      collection: 'tournaments',
      data: {
        name: 'Tata Steel Masters 2026',
        slug: 'tata-steel-masters-2026',
        category: 'popular_tournament',
        type: 'super_tournament',
        format: 'classical',
        location: 'Wijk aan Zee, Netherlands',
        startDate: new Date('2026-01-16').toISOString(),
        endDate: new Date('2026-02-01').toISOString(),
        isFeatured: true,
        externalLink: 'https://tatasteelchess.com',
      },
      req,
    })

    academyCupDoc = await payload.create({
      collection: 'tournaments',
      data: {
        name: 'Academy Winter Championship 2026',
        slug: 'academy-winter-championship-2026',
        category: 'student_tournament',
        type: 'academy_championship',
        format: 'rapid',
        location: `${academyConfig.name} & Online`,
        startDate: new Date('2026-02-10').toISOString(),
        endDate: new Date('2026-02-15').toISOString(),
        isFeatured: true,
        players: [
          {
            playerName: 'Arjun Kumar',
            userRef: arjunUser.id,
            rating: 1580,
            score: 5.0,
            rank: 1,
            country: 'IND',
          },
          {
            playerName: 'Priya Sharma',
            userRef: priyaUser.id,
            rating: 1510,
            score: 4.0,
            rank: 2,
            country: 'IND',
          },
          {
            playerName: 'Rahul Nair',
            rating: 1440,
            score: 3.5,
            rank: 3,
            country: 'IND',
          },
          {
            playerName: 'Rohit Verma',
            userRef: rohitUser.id,
            rating: 1310,
            score: 2.0,
            rank: 4,
            country: 'IND',
          },
        ],
      },
      req,
    })

    await payload.create({
      collection: 'tournaments',
      data: {
        name: 'District Rapid Open 2026',
        slug: 'district-rapid-open-2026',
        category: 'popular_tournament',
        type: 'fide_open',
        format: 'rapid',
        location: 'District Chess Association Hall',
        startDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 16 * 86400000).toISOString(),
        isFeatured: true,
      },
      req,
    })
  } else {
    tataSteelDoc = existingTournaments.docs[0]
    academyCupDoc = existingTournaments.docs[1] || existingTournaments.docs[0]
  }

  // ====================================================
  // 10. SEED GAMES & GAME REVIEWS
  // ====================================================
  payload.logger.info('⚔️ [10/13] Seeding Master and Student Games...')
  const existingGames = await payload.find({ collection: 'games', limit: 1, req })
  let studentGameDoc: any

  if (existingGames.totalDocs === 0) {
    // Game 1: GM Gukesh vs Ding Liren
    const gukeshPgn = `[Event "Tata Steel Masters 2026"]
[Site "Wijk aan Zee NED"]
[Date "2026.01.20"]
[Round "5"]
[White "Gukesh D"]
[Black "Ding Liren"]
[Result "1-0"]
[WhiteElo "2794"]
[BlackElo "2745"]
[WhiteTitle "GM"]
[BlackTitle "GM"]
[ECO "E04"]
[Opening "Catalan Opening: Open Defense"]

1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. g3 dxc4 5. Bg2 a6 6. O-O Nc6 7. e3 Rb8 8. Nfd2 Qd7 9. Nxc4 b5 10. Ncd2 Bb7 11. Nb3 Bd6 12. Nc3 O-O 13. e4 e5 14. d5 Ne7 15. Bg5 Ne8 16. Na5 Ba8 17. Rc1 h6 18. Be3 f5 19. exf5 Nxf5 20. Ne4 Nxe3 21. fxe3 Rxf1+ 22. Bxf1 Qf7 23. Nc6 Bxc6 24. Rxc6 a5 25. Bh3 Kh8 26. Be6 Qg6 27. Qf3 Nf6 28. Bf5 Qf7 29. Nxd6 cxd6 30. Rxd6 Qc7 31. Rc6 Qd8 32. Be6 e4 33. Qf5 b4 34. d6 a4 35. d7 1-0`

    await payload.create({
      collection: 'games',
      data: {
        title: 'GM Gukesh D vs GM Ding Liren (1-0)',
        gameType: 'popular_tournament',
        tournament: tataSteelDoc?.id,
        round: '5',
        datePlayed: new Date('2026-01-20').toISOString(),
        result: '1-0',
        eco: 'E04',
        openingName: 'Catalan Opening: Open Defense',
        pgn: gukeshPgn,
        isFeatured: true,
        keyThemes: ['opening_novelty', 'piece_activity', 'attacking_king'],
        white: {
          name: 'Gukesh D',
          fideTitle: 'GM',
          rating: 2794,
        },
        black: {
          name: 'Ding Liren',
          fideTitle: 'GM',
          rating: 2745,
        },
      },
      req,
    })

    // Game 2: Arjun Kumar vs Rahul Nair
    studentGameDoc = await payload.create({
      collection: 'games',
      data: {
        title: 'Arjun Kumar vs Rahul Nair (1-0)',
        gameType: 'student_game',
        result: '1-0',
        datePlayed: new Date(Date.now() - 4 * 86400000).toISOString(),
        eco: 'B90',
        openingName: 'Sicilian Defense: Najdorf Variation',
        totalMoves: 34,
        white: {
          name: 'Arjun Kumar',
          rating: 1580,
          student: arjunUser.id,
        },
        black: {
          name: 'Rahul Nair',
          rating: 1510,
        },
        pgn: `[Event "Academy Winter League"]\n[White "Arjun Kumar"]\n[Black "Rahul Nair"]\n[Result "1-0"]\n[ECO "B90"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O Nbd7 11. g4 b5 12. g5 b4 13. Ne2 Ne8 14. f4 a5 15. f5 a4 16. Nbd4 exd4 17. Nxd4 b3 18. Kb1 bxc2+ 19. Nxc2 Bb3 20. axb3 axb3 21. Na3 Ne5 22. h4 Ra4 23. Bd4 Qa8 24. Qe3 Nc7 25. Rh3 Rb8 26. Be2 Bf8 27. h5 Nb5 28. Bxb5 Rxb5 29. g6 Rba5 30. h6 fxg6 31. fxg6 hxg6 32. hxg7 Bxg7 33. Qxb3+ Kf8 34. Rf1+ 1-0`,
        isFeatured: true,
      },
      req,
    })

    // Game 3: Aarav Sharma vs Kavya Patel
    const studentPgn = `[Event "Academy Winter Championship 2026"]
[Site "${academyConfig.name}"]
[Date "2026.02.12"]
[Round "3"]
[White "Aarav Sharma"]
[Black "Kavya Patel"]
[Result "1-0"]
[WhiteElo "1540"]
[BlackElo "1490"]
[ECO "B01"]
[Opening "Scandinavian Defense"]

1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 c6 5. Nf3 Nf6 6. Bc4 Bf5 7. Bd2 e6 8. Nd5 Qd8 9. Nxf6+ Qxf6 10. Qe2 Bg4 11. O-O-O Bxf3 12. gxf3 Nd7 13. d5 cxd5 14. Bxd5 Ba3 15. c3 O-O 16. Be4 Be7 17. Rhg1 Qh4 18. Rg4 Qxh2 19. f4 Nf6 20. Rh1 Qxh1+ 21. Bxh1 Nxg4 22. Qxg4 Rab8 23. f5 exf5 24. Qxf5 Bf6 25. Be4 1-0`

    await payload.create({
      collection: 'games',
      data: {
        title: 'Aarav Sharma vs Kavya Patel (1-0)',
        gameType: 'student_game',
        tournament: academyCupDoc?.id,
        round: '3',
        datePlayed: new Date('2026-02-12').toISOString(),
        result: '1-0',
        eco: 'B01',
        openingName: 'Scandinavian Defense: Mieses-Kotroc Variation',
        pgn: studentPgn,
        isFeatured: false,
        keyThemes: ['tactical_brilliancy', 'attacking_king', 'piece_activity'],
        white: {
          name: 'Aarav Sharma',
          rating: 1540,
        },
        black: {
          name: 'Kavya Patel',
          rating: 1490,
        },
      },
      req,
    })
  } else {
    studentGameDoc = existingGames.docs[0]
  }

  // Coach Game Review
  const existingReviews = await payload.find({ collection: 'game-reviews', limit: 5, req })
  if (existingReviews.totalDocs < 2 && studentGameDoc) {
    if (existingReviews.totalDocs === 0) {
      await payload.create({
        collection: 'game-reviews',
        data: {
          student: arjunUser.id,
          game: studentGameDoc.id,
          assignedCoach: coachUser.id,
          requestNote: 'Coach, where did my attack lose momentum after Move 22...Ne5? Could I have played Bxf7+ earlier?',
          status: 'completed',
          annotatedPgn: studentGameDoc.pgn || '',
          keyMistakes: 'Move 21. Na3 allowed Black a counter-sacrifice on the a-file. Look out for faster pawn advances.',
          studyPlan: 'Review Sicilian Najdorf English Attack pawn storm theory in Video Class #2.',
          completedAt: new Date().toISOString(),
        },
        req,
      })
    }
    await payload.create({
      collection: 'game-reviews',
      data: {
        student: priyaUser.id,
        game: studentGameDoc.id,
        assignedCoach: coachUser.id,
        requestNote: 'Coach, how should I improve my defense against kingside pawn storm attacks in the Sicilian?',
        status: 'completed',
        annotatedPgn: studentGameDoc.pgn || '',
        keyMistakes: 'Allowed White knight to dominate d5 without challenging the center with d5 break.',
        studyPlan: 'Practice pawn structures and counter-attacking in Video Class #2.',
        completedAt: new Date().toISOString(),
      },
      req,
    })
  }

  // ====================================================
  // 11. SEED COACH AVAILABILITY & 1-ON-1 SESSIONS
  // ====================================================
  payload.logger.info('📅 [11/13] Seeding Coach Availability & Sessions...')
  const existingAvail = await payload.find({ collection: 'coach-availability', limit: 1, req })

  if (existingAvail.totalDocs === 0) {
    await payload.create({
      collection: 'coach-availability',
      data: {
        coach: coachUser.id,
        scheduleDays: ['saturday', 'sunday'],
        startTime: '10:00',
        endTime: '13:00',
        slotDurationMins: 60,
        isActive: true,
      },
      req,
    })
  }

  const existingOneOnOne = await payload.find({ collection: 'one-on-one-sessions', limit: 1, req })
  if (existingOneOnOne.totalDocs === 0) {
    await payload.create({
      collection: 'one-on-one-sessions',
      data: {
        student: arjunUser.id,
        coach: coachUser.id,
        scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
        durationMins: 60,
        sessionType: 'personalized_coaching',
        studentGoals: 'Master the Sicilian Najdorf critical lines and improve converting piece advantages into winning endgames.',
        meetLink: 'https://meet.google.com/xyz-madurai-chess',
        status: 'confirmed',
        amount: 800,
      },
      req,
    })

    await payload.create({
      collection: 'one-on-one-sessions',
      data: {
        student: priyaUser.id,
        coach: coachUser.id,
        scheduledAt: new Date(Date.now() - 4 * 86400000).toISOString(),
        durationMins: 60,
        sessionType: 'game_analysis',
        studentGoals: 'Analyze round 5 game from State Championship and identify opening inaccuracy.',
        meetLink: 'https://meet.google.com/xyz-madurai-chess',
        status: 'completed',
        coachNotes: 'Priya demonstrated sound calculation. Advised to be more watchful of opponent knight outposts.',
        amount: 800,
      },
      req,
    })
  }

  // ====================================================
  // 12. SEED ACHIEVEMENTS
  // ====================================================
  payload.logger.info('🏆 [12/13] Seeding Student Achievements...')
  let mediaIdToUse = defaultMediaId

  if (!mediaIdToUse) {
    const existingMedia = await payload.find({ collection: 'media', limit: 1, req })
    if (existingMedia.totalDocs > 0) {
      mediaIdToUse = existingMedia.docs[0].id
    } else {
      try {
        const fallbackCandidates = [
          path.resolve('public/images/demo/ach-state-champion.webp'),
          path.resolve('public/images/about-chess.webp'),
        ]
        const validPath = fallbackCandidates.find((p) => fs.existsSync(p))
        if (validPath) {
          const mediaDoc = await payload.create({
            collection: 'media',
            data: {
              alt: 'Chess Academy Championship Trophy Showcase',
            },
            filePath: validPath,
            req,
          })
          mediaIdToUse = mediaDoc.id
        }
      } catch (err: any) {
        payload.logger.warn(`Could not create placeholder media: ${err?.message}`)
      }
    }
  }

  if (mediaIdToUse) {
    const sampleAchievements = [
      {
        title: 'Tamil Nadu State U-14 Open Champion 2024',
        studentName: 'Arjun Kumar',
        description: 'Arjun produced an emphatic 7.5/8 tournament performance, defeating 3 rated players and securing the State Champion gold trophy in Chennai.',
        date: new Date('2024-11-12').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
      {
        title: 'National Amateur Chess Championship – Silver Medal',
        studentName: 'Priya Sharma',
        description: 'Priya demonstrated remarkable tactical resilience, claiming the national 2nd prize in the Classical Under-1600 category with an unbeaten score of 6.5/8.',
        date: new Date('2024-09-24').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
      {
        title: 'FIDE 1700 Rating Milestone Achieved',
        studentName: 'Rahul Nair',
        description: 'Rahul gained +88 FIDE classical rating points over three consecutive open tournaments, officially crossing the FIDE 1700 benchmark.',
        date: new Date('2024-10-15').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
      {
        title: 'District Youth Festival 1st Place (6/6 Sweep)',
        studentName: 'Kavin Siddharth',
        description: 'Kavin clinched clean 6 victories in 6 rounds at the District Youth Championship, securing entry into the state team selection camp.',
        date: new Date('2024-12-05').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
      {
        title: 'Best Female Player Award – All India FIDE Open',
        studentName: 'Ananya Sundaram',
        description: 'Ananya was honored with the Best Female Player trophy at the Coimbatore Open FIDE Tournament, defeating two Candidate Masters.',
        date: new Date('2025-01-18').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
      {
        title: 'State Rapid Chess Olympiad Silver Medallist',
        studentName: 'Rohit Verma',
        description: 'Rohit showcased exemplary endgame technique and clock management, bagging the silver medal in the State Rapid Chess Olympiad.',
        date: new Date('2025-02-02').toISOString(),
        isPublished: true,
        image: mediaIdToUse,
      },
    ]

    for (const ach of sampleAchievements) {
      const existing = await payload.find({
        collection: 'achievements',
        where: { title: { equals: ach.title } },
        limit: 1,
        req,
      })

      if (existing.totalDocs === 0) {
        await payload.create({
          collection: 'achievements',
          data: ach as any,
          req,
        })
      }
    }
  }

  // ====================================================
  // 13. SEED NOTIFICATIONS
  // ====================================================
  payload.logger.info('🔔 [13/13] Seeding Notifications...')
  const existingNotifs = await payload.find({
    collection: 'notifications',
    where: { user: { equals: arjunUser.id } },
    limit: 1,
    req,
  })

  if (existingNotifs.totalDocs === 0) {
    const notifs = [
      {
        user: arjunUser.id,
        type: 'game-review',
        message: 'Coach FM Maheswaran has accepted your game review for "Arjun vs Rahul"!',
        link: '/coach/reviews',
        isRead: false,
      },
      {
        user: arjunUser.id,
        type: 'tournament',
        message: 'Academy Winter Championship 2026 registration is live! Check current standings.',
        link: '/tournaments/academy-winter-championship-2026',
        isRead: false,
      },
      {
        user: arjunUser.id,
        type: 'attendance',
        message: 'Attendance recorded: Present for Batch "Weekend Tactical Mastery". Keep the streak!',
        link: '/attendance',
        isRead: false,
      },
    ]

    for (const n of notifs) {
      await payload.create({
        collection: 'notifications',
        data: n as any,
        req,
      })
    }
  }

  payload.logger.info('🎉 Comprehensive Realistic Chess Academy Seeding Completed!')
}
