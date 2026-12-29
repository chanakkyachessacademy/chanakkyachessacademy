import type { Payload } from 'payload'
import { academyConfig } from '@/config/academy.config'
import { seedShowcaseMediaAndPolish } from './seed-showcase-media'

function makeLexicalParagraphs(paragraphs: Array<{ heading?: string; text: string }>) {
  const children: any[] = []
  for (const item of paragraphs) {
    if (item.heading) {
      children.push({
        type: 'heading',
        tag: 'h2',
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        children: [
          {
            type: 'text',
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
            text: item.heading,
            version: 1,
          },
        ],
      })
    }
    children.push({
      type: 'paragraph',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'text',
          detail: 0,
          format: 0,
          mode: 'normal',
          style: '',
          text: item.text,
          version: 1,
        },
      ],
    })
  }
  return {
    root: {
      type: 'root',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      children,
    },
  }
}

export async function seedShowcaseData(payload: Payload): Promise<void> {
  payload.logger.info('✨ Seeding Rich Client Demo Showcase Data...')

  // ----------------------------------------------------
  // 1. CLEAN UP TEST ARTIFACTS & LEGACY BRANDING IN DB
  // ----------------------------------------------------
  for (const testCourseTitle of ['Hidden', 'Newer', 'Active']) {
    const found = await payload.find({
      collection: 'courses',
      where: { title: { equals: testCourseTitle } },
      limit: 20,
    })
    for (const doc of found.docs) {
      await payload.delete({ collection: 'courses', id: doc.id, disableTransaction: true })
    }
  }

  for (const testHwTitle of ['Past due assignment', 'Solve the daily puzzle', 'Annotate the game']) {
    const found = await payload.find({
      collection: 'homework',
      where: { title: { equals: testHwTitle } },
      limit: 20,
    })
    for (const doc of found.docs) {
      await payload.delete({ collection: 'homework', id: doc.id, disableTransaction: true })
    }
  }

  // Deduplicate Academy Winter Championship & clean Madurai references in tournaments
  const existingTournaments = await payload.find({ collection: 'tournaments', limit: 50 })
  const seenTournamentSlugs = new Set<string>()
  for (const t of existingTournaments.docs as any[]) {
    if (t.name === 'Madurai District Rapid Open 2026' || t.slug === 'madurai-district-rapid-open-2026') {
      await payload.update({
        collection: 'tournaments',
        id: t.id,
        disableTransaction: true,
        data: {
          name: 'District Rapid Open 2026',
          slug: 'district-rapid-open-2026',
          location: 'District Chess Association Hall',
        },
      })
      seenTournamentSlugs.add('district-rapid-open-2026')
      continue
    }
    if (seenTournamentSlugs.has(t.slug)) {
      await payload.delete({ collection: 'tournaments', id: t.id, disableTransaction: true })
    } else {
      seenTournamentSlugs.add(t.slug)
    }
  }

  // Clean Madurai references in achievements
  const existingAchievements = await payload.find({ collection: 'achievements', limit: 50 })
  for (const ach of existingAchievements.docs as any[]) {
    if (typeof ach.title === 'string' && ach.title.includes('Madurai')) {
      await payload.update({
        collection: 'achievements',
        id: ach.id,
        disableTransaction: true,
        data: {
          title: ach.title.replace(/Madurai /g, ''),
          description: typeof ach.description === 'string' ? ach.description.replace(/Madurai /g, '') : ach.description,
        },
      })
    }
  }

  // Clean old coach names in notifications
  const existingNotifs = await payload.find({ collection: 'notifications', limit: 100 })
  for (const n of existingNotifs.docs as any[]) {
    if (typeof n.message === 'string' && n.message.includes('FM Maheswaran')) {
      await payload.update({
        collection: 'notifications',
        id: n.id,
        disableTransaction: true,
        data: { message: n.message.replace(/Coach FM Maheswaran/g, academyConfig.coach.name) },
      })
    }
  }

  // ----------------------------------------------------
  // 2. SEED CLEAN DEMO CLIENT ACCOUNTS
  // ----------------------------------------------------
  const demoUsers = [
    {
      email: 'admin@yourchessacademy.com',
      password: 'DemoAdmin@2026',
      name: 'Academy Director',
      roles: ['admin'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'coach@yourchessacademy.com',
      password: 'DemoCoach@2026',
      name: academyConfig.coach.name,
      roles: ['coach'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'student@yourchessacademy.com',
      password: 'DemoStudent@2026',
      name: 'Aarav Mehta',
      roles: ['user'],
      plan: 'advanced',
      isPremium: true,
    },
    {
      email: 'priya.demo@yourchessacademy.com',
      password: 'DemoStudent@2026',
      name: 'Priya Nair',
      roles: ['user'],
      plan: 'intermediate',
      isPremium: true,
    },
    {
      email: 'free@yourchessacademy.com',
      password: 'DemoStudent@2026',
      name: 'Rohan Kapoor',
      roles: ['user'],
      plan: 'none',
      isPremium: false,
    },
  ]

  const demoUserMap: Record<string, any> = {}
  for (const u of demoUsers) {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: u.email } },
      limit: 1,
    })

    if (existing.docs.length > 0) {
      demoUserMap[u.email] = await payload.update({
        collection: 'users',
        id: existing.docs[0].id,
        disableTransaction: true,
        data: {
          name: u.name,
          password: u.password,
          roles: u.roles as any,
          plan: u.plan as any,
          isPremium: u.isPremium,
        },
        context: { isSeeding: true, skipPrivilegeCheck: true },
      })
    } else {
      demoUserMap[u.email] = await payload.create({
        collection: 'users',
        disableTransaction: true,
        data: {
          email: u.email,
          password: u.password,
          name: u.name,
          roles: u.roles as any,
          plan: u.plan as any,
          isPremium: u.isPremium,
        },
        context: { isSeeding: true, skipPrivilegeCheck: true },
      })
    }
  }

  const demoAdmin = demoUserMap['admin@yourchessacademy.com']
  const demoCoach = demoUserMap['coach@yourchessacademy.com']
  const demoStudent = demoUserMap['student@yourchessacademy.com']
  const demoPriya = demoUserMap['priya.demo@yourchessacademy.com']
  const demoFree = demoUserMap['free@yourchessacademy.com']

  // Fetch media & video classes for linking
  const mediaRes = await payload.find({ collection: 'media', limit: 5 })
  const defaultMediaId = mediaRes.docs[0]?.id

  const videoRes = await payload.find({ collection: 'video-classes', sort: 'order', limit: 50 })
  const videoIds = videoRes.docs.map((v) => v.id)

  // ----------------------------------------------------
  // 3. SEED ADDITIONAL COURSES (4 COMPLETE COURSES)
  // ----------------------------------------------------
  if (videoIds.length >= 6) {
    const extraCourses = [
      {
        title: 'Dynamic Opening Repertoire: Sicilian, Italian & Queen’s Gambit',
        slug: 'dynamic-opening-repertoire',
        level: 'intermediate' as const,
        isPremium: true,
        estimatedHours: 10,
        isPublished: true,
        order: 3,
        modules: [
          {
            moduleTitle: 'Module 1: Classic 1.e4 Battles — Italian & Ruy Lopez',
            moduleDescription: 'Core tactical plans, central breaks, and piece coordination in open games.',
            lessons: videoIds.slice(0, 3),
          },
          {
            moduleTitle: 'Module 2: Counter-Attacking with the Sicilian & Queen’s Gambit',
            moduleDescription: 'Imbalanced pawn structures and active piece play for ambitious tournament players.',
            lessons: videoIds.slice(3, 6),
          },
        ],
      },
      {
        title: 'Grandmaster Endgames & Calculation Mastery',
        slug: 'grandmaster-endgames-calculation',
        level: 'advanced' as const,
        isPremium: true,
        estimatedHours: 16,
        isPublished: true,
        order: 4,
        modules: [
          {
            moduleTitle: 'Module 1: Rook Endgames — Lucena & Philidor Mastery',
            moduleDescription: 'Convert extra pawns and defend difficult rook endings with confidence.',
            lessons: videoIds.slice(6, 9),
          },
          {
            moduleTitle: 'Module 2: Minor Piece Imbalances & Candidate Moves',
            moduleDescription: 'Deep calculation trees, prophylaxis, and opposite-colored bishop technique.',
            lessons: videoIds.slice(9, 12),
          },
          {
            moduleTitle: 'Module 3: Grandmaster Classic Game Breakdowns',
            moduleDescription: 'Learn conversion and attacking precision from World Championship games.',
            lessons: videoIds.slice(12, 16),
          },
        ],
      },
    ]

    for (const c of extraCourses) {
      const existing = await payload.find({
        collection: 'courses',
        where: { slug: { equals: c.slug } },
        limit: 1,
      })
      if (existing.totalDocs === 0) {
        await payload.create({ collection: 'courses', disableTransaction: true, data: c as any })
      }
    }
  }

  // ----------------------------------------------------
  // 4. SEED BATCHES & ATTENDANCE FOR DEMO COACH & STUDENTS
  // ----------------------------------------------------
  const demoBatchesData = [
    {
      name: 'Weekend Grandmaster Prep (1600+ Advanced)',
      level: 'advanced' as const,
      scheduleDays: ['saturday', 'sunday'] as any,
      timing: '10:00 AM - 11:30 AM',
      coaches: [demoCoach.id],
      students: [demoStudent.id, demoPriya.id],
      isActive: true,
    },
    {
      name: 'Evening Tactical Tigers (U-14 Intermediate)',
      level: 'intermediate' as const,
      scheduleDays: ['tuesday', 'thursday'] as any,
      timing: '06:00 PM - 07:30 PM',
      coaches: [demoCoach.id],
      students: [demoStudent.id, demoPriya.id],
      isActive: true,
    },
    {
      name: 'Beginner Pawn Stars (Foundations)',
      level: 'beginner' as const,
      scheduleDays: ['monday', 'wednesday'] as any,
      timing: '04:30 PM - 05:30 PM',
      coaches: [demoCoach.id],
      students: [demoFree.id],
      isActive: true,
    },
  ]

  let primaryBatch: any
  for (const b of demoBatchesData) {
    const existing = await payload.find({
      collection: 'batches',
      where: { name: { equals: b.name } },
      limit: 1,
    })
    if (existing.totalDocs === 0) {
      const created = await payload.create({ collection: 'batches', disableTransaction: true, data: b })
      if (!primaryBatch) primaryBatch = created
    } else {
      const updated = await payload.update({
        collection: 'batches',
        id: existing.docs[0].id,
        disableTransaction: true,
        data: { coaches: b.coaches, students: b.students, isActive: true },
      })
      if (!primaryBatch) primaryBatch = updated
    }
  }

  if (primaryBatch) {
    const existingDemoAttendance = await payload.find({
      collection: 'attendance-records',
      where: { student: { equals: demoStudent.id } },
      limit: 1,
    })

    if (existingDemoAttendance.totalDocs === 0) {
      const demoTopics = [
        'Calculation Trees & Candidate Move Selection',
        'Sicilian Najdorf: English Attack Pawns Storm',
        'Lucena & Philidor Rook Endgame Technique',
        'Converting Positional Advantages in the Middlegame',
      ]

      for (let i = 0; i < demoTopics.length; i++) {
        const sessionDate = new Date(Date.now() - (i + 1) * 4 * 86400000).toISOString()
        const session = await payload.create({
          collection: 'attendance-sessions',
          disableTransaction: true,
          data: {
            sessionDate,
            batch: primaryBatch.id,
            coach: demoCoach.id,
            topic: demoTopics[i],
            notes: `Interactive sparring & tactical drills covering ${demoTopics[i]}.`,
          },
        })

        await payload.create({
          collection: 'attendance-records',
          disableTransaction: true,
          data: {
            session: session.id,
            student: demoStudent.id,
            batch: primaryBatch.id,
            sessionDate,
            status: 'present',
            remarks: 'Sharp tactical calculation and active participation.',
          },
        })

        await payload.create({
          collection: 'attendance-records',
          disableTransaction: true,
          data: {
            session: session.id,
            student: demoPriya.id,
            batch: primaryBatch.id,
            sessionDate,
            status: i === 2 ? 'late' : 'present',
            remarks: 'Consistent improvement in endgame precision.',
          },
        })
      }
    }
  }

  // ----------------------------------------------------
  // 5. COACH AVAILABILITY & 1-ON-1 SESSIONS
  // ----------------------------------------------------
  const existingDemoAvail = await payload.find({
    collection: 'coach-availability',
    where: { coach: { equals: demoCoach.id } },
    limit: 1,
  })
  if (existingDemoAvail.totalDocs === 0) {
    await payload.create({
      collection: 'coach-availability',
      disableTransaction: true,
      data: {
        coach: demoCoach.id,
        scheduleDays: ['monday', 'wednesday', 'friday', 'saturday', 'sunday'],
        startTime: '10:00',
        endTime: '19:00',
        slotDurationMins: 60,
        isActive: true,
      },
    })
  }

  const existingDemoSessions = await payload.find({
    collection: 'one-on-one-sessions',
    where: { student: { equals: demoStudent.id } },
    limit: 1,
  })
  if (existingDemoSessions.totalDocs === 0) {
    await payload.create({
      collection: 'one-on-one-sessions',
      disableTransaction: true,
      data: {
        student: demoStudent.id,
        coach: demoCoach.id,
        scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
        durationMins: 60,
        sessionType: 'personalized_coaching',
        studentGoals: 'Tournament prep against 1.d4 Queen’s Gambit and endgame pawn-break calculation.',
        meetLink: 'https://meet.google.com/demo-chess-session',
        status: 'confirmed',
        amount: 499,
      },
    })

    await payload.create({
      collection: 'one-on-one-sessions',
      disableTransaction: true,
      data: {
        student: demoStudent.id,
        coach: demoCoach.id,
        scheduledAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        durationMins: 60,
        sessionType: 'deep_dive',
        studentGoals: 'Full review of District Rapid Championship rounds 3 and 5.',
        meetLink: 'https://meet.google.com/demo-chess-session',
        status: 'completed',
        coachNotes: 'Strong opening intuition. Focus next week on rook endgame activity before pushing passed pawns.',
        amount: 799,
      },
    })
  }

  // ----------------------------------------------------
  // 6. HOMEWORK ASSIGNMENTS FOR DEMO STUDENT
  // ----------------------------------------------------
  const existingDemoHw = await payload.find({
    collection: 'homework',
    where: { student: { equals: demoStudent.id } },
    limit: 1,
  })

  if (existingDemoHw.totalDocs === 0) {
    await payload.create({
      collection: 'homework',
      user: demoAdmin,
      disableTransaction: true,
      data: {
        student: demoStudent.id,
        coach: demoCoach.id,
        title: 'Annotate Morphy’s Opera Game (Move 7 to Checkmate)',
        instructions: 'Walk through the Opera Game in Games Explorer, identify the key pin on d7, and summarize why piece development beat material.',
        dueAt: new Date(Date.now() + 3 * 86400000).toISOString(),
        status: 'assigned',
      },
    })

    await payload.create({
      collection: 'homework',
      user: demoAdmin,
      disableTransaction: true,
      data: {
        student: demoStudent.id,
        coach: demoCoach.id,
        title: 'Solve 5 Rook Endgame Lucena Drills',
        instructions: 'Set up the Lucena bridge position in the Board Editor and submit your winning move sequence against Stockfish.',
        dueAt: new Date(Date.now() + 5 * 86400000).toISOString(),
        submission: '1. Rf1+ Ke7 2. Rf4! building the bridge on the 4th rank before marching the King out.',
        status: 'submitted',
      },
    })

    await payload.create({
      collection: 'homework',
      user: demoAdmin,
      disableTransaction: true,
      data: {
        student: demoStudent.id,
        coach: demoCoach.id,
        title: 'Sicilian Najdorf Key Pawn Breaks Analysis',
        instructions: 'Compare ...e5 vs ...e6 setups and list three tactical motifs on the c-file.',
        dueAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        submission: 'Submitted 3 annotated variations from Video Class #2.',
        feedback: 'Well structured! Pay special attention to the d5 outpost when playing ...e5.',
        status: 'reviewed',
      },
    })
  }

  // ----------------------------------------------------
  // 7. ENSURE TODAY'S PUZZLE & RICH PUZZLE ATTEMPTS
  // ----------------------------------------------------
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayPuzzles = await payload.find({
    collection: 'daily-puzzles',
    where: { puzzleDate: { greater_than_equal: todayStart.toISOString() } },
    limit: 1,
  })

  let activePuzzle = todayPuzzles.docs[0]
  if (!activePuzzle) {
    const allPuzzles = await payload.find({ collection: 'daily-puzzles', limit: 1 })
    if (allPuzzles.docs[0]) {
      activePuzzle = await payload.update({
        collection: 'daily-puzzles',
        id: allPuzzles.docs[0].id,
        disableTransaction: true,
        data: { puzzleDate: new Date().toISOString() },
      })
    }
  }

  if (activePuzzle) {
    const existingDemoAttempts = await payload.find({
      collection: 'puzzle-attempts',
      where: { user: { equals: demoStudent.id } },
      limit: 1,
    })

    if (existingDemoAttempts.totalDocs === 0) {
      const solvers = [
        { user: demoStudent.id, count: 22, baseRating: 1780 },
        { user: demoPriya.id, count: 16, baseRating: 1660 },
      ]
      for (const s of solvers) {
        for (let i = 0; i < s.count; i++) {
          await payload.create({
            collection: 'puzzle-attempts',
            disableTransaction: true,
            data: {
              user: s.user,
              puzzle: activePuzzle.id,
              solved: true,
              timeMs: 9500 + i * 1100,
              ratingBefore: s.baseRating - 10,
              ratingAfter: s.baseRating + i * 3,
              ratingChange: 14,
            },
          })
        }
      }
    }
  }

  // ----------------------------------------------------
  // 8. SEED ADDITIONAL MASTER GAMES & DEMO GAME REVIEWS
  // ----------------------------------------------------
  const extraGames = [
    {
      title: 'Paul Morphy vs Duke of Brunswick (1-0) — The Opera Game',
      gameType: 'popular_tournament' as const,
      round: 'Exhibition',
      datePlayed: new Date('1858-11-02').toISOString(),
      result: '1-0' as const,
      eco: 'C41',
      openingName: 'Philidor Defense',
      isFeatured: true,
      keyThemes: ['piece_activity', 'tactical_brilliancy', 'attacking_king'],
      white: { name: 'Paul Morphy', rating: 2600 },
      black: { name: 'Duke of Brunswick & Count Isouard', rating: 2100 },
      pgn: `[Event "Paris Opera House"]\n[Site "Paris FRA"]\n[Date "1858.11.02"]\n[White "Paul Morphy"]\n[Black "Duke of Brunswick / Count Isouard"]\n[Result "1-0"]\n[ECO "C41"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
    },
    {
      title: 'Aarav Mehta vs Priya Nair (1-0) — Academy Rapid Showcase',
      gameType: 'student_game' as const,
      round: '4',
      datePlayed: new Date(Date.now() - 2 * 86400000).toISOString(),
      result: '1-0' as const,
      eco: 'C50',
      openingName: 'Italian Game: Giuoco Piano',
      isFeatured: true,
      keyThemes: ['tactical_brilliancy', 'piece_activity'],
      white: { name: 'Aarav Mehta', rating: 1620, student: demoStudent.id },
      black: { name: 'Priya Nair', rating: 1545, student: demoPriya.id },
      pgn: `[Event "Academy Spring Showcase"]\n[Site "${academyConfig.name}"]\n[White "Aarav Mehta"]\n[Black "Priya Nair"]\n[Result "1-0"]\n[ECO "C50"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 13. Ne4 Qb6 14. Nc5 Qxb3 15. Bxb3 b6 16. Ne4 Be6 17. Neg5 Bf5 18. Rac1 h6 19. Ne4 Rfd8 20. Ne5 Rac8 21. Ng3 Be6 22. Ba4 1-0`,
    },
  ]

  let demoStudentGameDoc: any
  for (const g of extraGames) {
    const existing = await payload.find({
      collection: 'games',
      where: { title: { equals: g.title } },
      limit: 1,
    })
    if (existing.totalDocs === 0) {
      const created = await payload.create({ collection: 'games', disableTransaction: true, data: g as any })
      if (g.gameType === 'student_game') demoStudentGameDoc = created
    } else if (g.gameType === 'student_game') {
      demoStudentGameDoc = existing.docs[0]
    }
  }

  if (demoStudentGameDoc) {
    const existingDemoReviews = await payload.find({
      collection: 'game-reviews',
      where: { student: { equals: demoStudent.id } },
      limit: 1,
    })

    if (existingDemoReviews.totalDocs === 0) {
      await payload.create({
        collection: 'game-reviews',
        disableTransaction: true,
        data: {
          student: demoStudent.id,
          game: demoStudentGameDoc.id,
          assignedCoach: demoCoach.id,
          requestNote: 'Coach, should I have played 14. Qa3 instead of 14. Nc5 to keep queens on the board?',
          status: 'completed',
          annotatedPgn: demoStudentGameDoc.pgn,
          keyMistakes: 'Allowing the queen trade on move 14 simplified the position, though White kept a pleasant edge against the isolated d-pawn.',
          studyPlan: 'Watch Video Masterclass #4 on Queen-side Minority Attacks & Isolated Queen Pawn plans.',
          completedAt: new Date(Date.now() - 86400000).toISOString(),
        },
      })

      await payload.create({
        collection: 'game-reviews',
        disableTransaction: true,
        data: {
          student: demoPriya.id,
          game: demoStudentGameDoc.id,
          assignedCoach: demoCoach.id,
          requestNote: 'Coach, how could Black neutralize White’s c-file pressure after 18. Rac1?',
          status: 'pending',
        },
      })
    }
  }

  // ----------------------------------------------------
  // 9. TOURNAMENTS & ACHIEVEMENTS
  // ----------------------------------------------------
  const springSlug = 'academy-spring-championship-2026'
  const existingSpring = await payload.find({
    collection: 'tournaments',
    where: { slug: { equals: springSlug } },
    limit: 1,
  })
  if (existingSpring.totalDocs === 0) {
    await payload.create({
      collection: 'tournaments',
      disableTransaction: true,
      data: {
        name: 'Academy Spring Championship 2026',
        slug: springSlug,
        category: 'student_tournament',
        type: 'academy_championship',
        format: 'rapid',
        location: `${academyConfig.name} Online Arena`,
        startDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 9 * 86400000).toISOString(),
        isFeatured: true,
        players: [
          { playerName: 'Aarav Mehta', userRef: demoStudent.id, rating: 1620, score: 4.5, rank: 1, country: 'IND' },
          { playerName: 'Priya Nair', userRef: demoPriya.id, rating: 1545, score: 4.0, rank: 2, country: 'IND' },
          { playerName: 'Arjun Kumar', rating: 1580, score: 3.5, rank: 3, country: 'IND' },
          { playerName: 'Rohan Kapoor', userRef: demoFree.id, rating: 1290, score: 2.5, rank: 4, country: 'IND' },
        ],
      },
    })
  }

  if (defaultMediaId) {
    const extraAchievements = [
      {
        title: 'National Under-15 Rapid Championship – Gold Medal',
        studentName: 'Aarav Mehta',
        description: 'Aarav scored an undefeated 8/9 in the National Rapid Championship, defeating two FIDE Masters in the final rounds.',
        date: new Date('2026-01-15').toISOString(),
        isPublished: true,
        image: defaultMediaId,
      },
      {
        title: 'International Youth Online Blitz Winner',
        studentName: 'Priya Nair',
        description: 'Priya topped a 140-player international field in the 5+3 Blitz Arena with an unbeaten 11-game streak.',
        date: new Date('2026-02-08').toISOString(),
        isPublished: true,
        image: defaultMediaId,
      },
    ]
    for (const ach of extraAchievements) {
      const existing = await payload.find({
        collection: 'achievements',
        where: { title: { equals: ach.title } },
        limit: 1,
      })
      if (existing.totalDocs === 0) {
        await payload.create({ collection: 'achievements', disableTransaction: true, data: ach as any })
      }
    }
  }

  // ----------------------------------------------------
  // 10. BLOG POSTS (/posts)
  // ----------------------------------------------------
  const samplePosts = [
    {
      title: '5 Tactical Patterns Every Junior Chess Player Must Master',
      slug: '5-tactical-patterns-every-junior-player-must-master',
      content: makeLexicalParagraphs([
        {
          heading: 'Why Pattern Recognition Wins Games',
          text: 'Before memorizing deep opening lines, every rising player should build instant recognition for core tactical motifs: forks, pins, skewers, discovered attacks, and back-rank mates.',
        },
        {
          heading: '1. The Double Attack & Knight Fork',
          text: 'Knights leap over pieces and threaten multiple targets simultaneously. Practicing 10 knight-fork puzzles daily rapidly sharpens board vision.',
        },
        {
          heading: '2. Pins, Skewers & Deflection',
          text: 'Long-range pieces (bishops, rooks, and queens) dominate open files and diagonals. Always check whether an opponent defender is overloaded.',
        },
      ]),
    },
    {
      title: 'How Engine Evaluation & Guided Coaching Accelerate Rating Growth',
      slug: 'how-engine-evaluation-and-coaching-accelerate-rating-growth',
      content: makeLexicalParagraphs([
        {
          heading: 'Turn Every Game into a Lesson',
          text: 'Playing rapid games without reviewing your mistakes leaves valuable rating points on the table. Combining Stockfish 17.1 blunder detection with coach commentary pinpoints exactly why an inaccuracy happened.',
        },
        {
          heading: 'Focus on Turning Points, Not Every Move',
          text: 'Instead of memorizing engine lines, examine the 2 or 3 critical moments where the evaluation swung — and ask what strategic idea you missed.',
        },
      ]),
    },
    {
      title: 'Preparing Your Child for Their First Rated Tournament',
      slug: 'preparing-your-child-for-their-first-rated-tournament',
      content: makeLexicalParagraphs([
        {
          heading: 'Clock Discipline & Tournament Mindset',
          text: 'In tournament chess, managing time and staying calm after a tough round matters just as much as tactical strength. Practice with live 15+10 clocks before event day.',
        },
        {
          heading: 'Post-Game Review Routine',
          text: 'Encourage young players to record their moves and submit key tournament games for structured coach feedback right inside their student dashboard.',
        },
      ]),
    },
    {
      title: 'Why Endgame Mastery Wins More Games Than Opening Tricks',
      slug: 'why-endgame-mastery-wins-more-games-than-opening-tricks',
      content: makeLexicalParagraphs([
        {
          heading: 'Convert Advantages with Confidence',
          text: 'Most close tournament battles are decided in rook-and-pawn or minor-piece endgames. Knowing the Lucena bridge, Philidor defense, and opposition turns draws into wins.',
        },
      ]),
    },
  ]

  for (const post of samplePosts) {
    const existing = await payload.find({
      collection: 'posts',
      where: { slug: { equals: post.slug } },
      limit: 1,
    })
    if (existing.totalDocs === 0) {
      await payload.create({
        collection: 'posts',
        disableTransaction: true,
        data: {
          title: post.title,
          slug: post.slug,
          _status: 'published',
          publishedAt: new Date().toISOString(),
          authors: [demoAdmin.id],
          heroImage: defaultMediaId,
          content: post.content as any,
        },
        context: { disableRevalidate: true },
      })
    }
  }

  // ----------------------------------------------------
  // 11. SAMPLE PAYMENT TRANSACTIONS (ADMIN LEDGER)
  // ----------------------------------------------------
  const existingPayments = await payload.find({ collection: 'payments', limit: 1 })
  if (existingPayments.totalDocs === 0) {
    const samplePayments = [
      {
        user: demoStudent.id,
        amount: 1999,
        currency: 'INR',
        status: 'successful',
        gateway: 'razorpay',
        bookingType: 'subscription',
        billingCycle: 'yearly',
        planName: 'Advanced: Grandmaster Path (Yearly)',
        orderId: 'order_demo_rzp_1001',
        paymentId: 'pay_demo_rzp_9001',
        notes: 'Annual Advanced membership activated via UPI.',
      },
      {
        user: demoPriya.id,
        amount: 999,
        currency: 'INR',
        status: 'successful',
        gateway: 'razorpay',
        bookingType: 'subscription',
        billingCycle: 'yearly',
        planName: 'Intermediate: Tactical Mastery (Yearly)',
        orderId: 'order_demo_rzp_1002',
        paymentId: 'pay_demo_rzp_9002',
        notes: 'Annual Intermediate membership via Razorpay Card.',
      },
      {
        user: demoStudent.id,
        amount: 24,
        currency: 'USD',
        status: 'successful',
        gateway: 'stripe',
        bookingType: 'session',
        billingCycle: 'one_time',
        planName: 'Deep-Dive 1-on-1 Masterclass (90 mins)',
        orderId: 'cs_demo_stripe_2001',
        paymentId: 'pi_demo_stripe_8001',
        notes: 'International Stripe checkout for 1-on-1 tournament prep.',
      },
      {
        user: demoPriya.id,
        amount: 1699,
        currency: 'INR',
        status: 'successful',
        gateway: 'bank_transfer',
        bookingType: 'class_pack',
        billingCycle: 'one_time',
        planName: 'Monthly 4-Session Coaching Pack',
        orderId: 'UTR-DEMO-482910',
        paymentId: 'UTR482910442',
        notes: 'Direct UPI bank transfer confirmed via WhatsApp screenshot.',
      },
    ]

    for (const p of samplePayments) {
      await payload.create({ collection: 'payments', disableTransaction: true, data: p as any })
    }
  }

  // ----------------------------------------------------
  // 12. STUDENT PROGRESS & NOTIFICATIONS FOR DEMO STUDENT
  // ----------------------------------------------------
  const existingDemoProgress = await payload.find({
    collection: 'progress',
    where: { user: { equals: demoStudent.id } },
    limit: 1,
  })
  if (existingDemoProgress.totalDocs === 0 && videoIds.length >= 3) {
    for (let i = 0; i < 3; i++) {
      await payload.create({
        collection: 'progress',
        disableTransaction: true,
        data: {
          user: demoStudent.id,
          videoClass: videoIds[i],
          watchPercent: i === 2 ? 75 : 100,
          completedAt: new Date(Date.now() - i * 86400000).toISOString(),
          notes: 'Completed tactical drills and opening variations.',
        },
      })
    }
  }

  const existingDemoNotifs = await payload.find({
    collection: 'notifications',
    where: { user: { equals: demoStudent.id } },
    limit: 1,
  })
  if (existingDemoNotifs.totalDocs === 0) {
    const notifs = [
      {
        user: demoStudent.id,
        type: 'game-review',
        message: `${academyConfig.coach.name} completed your game review for "Aarav Mehta vs Priya Nair"!`,
        link: '/games',
        isRead: false,
      },
      {
        user: demoStudent.id,
        type: 'general',
        message: 'Reminder: Your 1-on-1 Coaching Session is confirmed in 2 days.',
        link: '/dashboard',
        isRead: false,
      },
      {
        user: demoStudent.id,
        type: 'tournament',
        message: 'Academy Spring Championship 2026 standings & pairings are live!',
        link: '/tournaments/academy-spring-championship-2026',
        isRead: false,
      },
    ]
    for (const n of notifs) {
      await payload.create({ collection: 'notifications', disableTransaction: true, data: n as any })
    }
  }

  await seedShowcaseMediaAndPolish(payload, {
    adminId: demoAdmin?.id ? String(demoAdmin.id) : undefined,
    coachId: demoCoach?.id ? String(demoCoach.id) : undefined,
  })

  payload.logger.info('✨ Rich Client Demo Showcase Seeding Complete!')
}
