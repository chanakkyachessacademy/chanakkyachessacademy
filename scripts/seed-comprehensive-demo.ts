import 'dotenv/config'
import dns from 'dns'

try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch (_) {}

import path from 'path'
import fs from 'fs'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config'
import { academyConfig } from '../src/config/academy.config'

async function seedComprehensiveDemo() {
  console.log('🚀 Starting Comprehensive Realistic Chess Academy Demo Seeding...\n')
  const payload = await getPayload({ config: configPromise })

  // ====================================================
  // 1. SEED USERS
  // ====================================================
  console.log('👤 [1/10] Seeding Realistic Academy Users...')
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
      email: 'ananya.sundaram@gmail.com',
      password: 'Student@2026',
      name: 'Ananya Sundaram',
      roles: ['user'],
      plan: 'beginner',
      isPremium: true,
    },
    {
      email: 'kavin.siddharth@gmail.com',
      password: 'Student@2026',
      name: 'Kavin Siddharth',
      roles: ['user'],
      plan: 'beginner',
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
      })
      userDocs[u.email] = updated
      console.log(`  ✓ Synced user: ${u.name} (${u.email})`)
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
      })
      userDocs[u.email] = created
      console.log(`  + Created user: ${u.name} (${u.email})`)
    }
  }

  const coachUser = userDocs['coach.maheswaran@chess.com'] || userDocs['admin@maduraichess.com']
  const arjunUser = userDocs['arjun.kumar@gmail.com']
  const priyaUser = userDocs['priya.sharma@gmail.com']
  const rahulUser = userDocs['rahul.nair@gmail.com']
  const ananyaUser = userDocs['ananya.sundaram@gmail.com']
  const kavinUser = userDocs['kavin.siddharth@gmail.com']
  const rohitUser = userDocs['rohit.verma@gmail.com']

  // ====================================================
  // 2. SEED MEDIA ASSETS
  // ====================================================
  console.log('\n🖼️ [2/10] Seeding Media Assets for Academy & Achievements...')
  const mediaDocs: any[] = []

  const mediaFiles = [
    { file: 'public/images/about-chess.webp', alt: 'Chess Academy Students in Tournament Training' },
    { file: 'public/images/chess-coaching.webp', alt: 'Master Chess Coaching Session with FM Instructor' },
    { file: 'public/images/hero-chess.webp', alt: 'Grandmaster Chess Board with Wooden Pieces' },
    { file: 'public/images/coach-maheswaran.webp', alt: 'Head Coach FIDE Master Maheswaran' },
  ]

  for (const m of mediaFiles) {
    const fullPath = path.resolve(m.file)
    if (fs.existsSync(fullPath)) {
      try {
        const existing = await payload.find({
          collection: 'media',
          where: { alt: { equals: m.alt } },
          limit: 1,
        })

        if (existing.totalDocs > 0) {
          mediaDocs.push(existing.docs[0])
          console.log(`  ✓ Reusing media: ${m.alt}`)
        } else {
          const created = await payload.create({
            collection: 'media',
            filePath: fullPath,
            data: { alt: m.alt },
          })
          mediaDocs.push(created)
          console.log(`  + Uploaded media: ${m.alt}`)
        }
      } catch (err: any) {
        console.warn(`  ⚠️ Media upload skipped for ${m.file}:`, err.message)
      }
    }
  }

  // Fallback media if none was created
  if (mediaDocs.length === 0) {
    const fallback = await payload.find({ collection: 'media', limit: 1 })
    if (fallback.totalDocs > 0) {
      mediaDocs.push(fallback.docs[0])
    }
  }
  const defaultMediaId = mediaDocs[0]?.id

  // ====================================================
  // 3. SEED ACHIEVEMENTS
  // ====================================================
  console.log('\n🏆 [3/10] Seeding Student Achievements...')
  const sampleAchievements = [
    {
      title: 'Tamil Nadu State U-14 Open Champion 2024',
      studentName: 'Arjun Kumar',
      description: 'Arjun produced an emphatic 7.5/8 tournament performance, defeating 3 rated players and securing the State Champion gold trophy in Chennai.',
      date: new Date('2024-11-12').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
    {
      title: 'National Amateur Chess Championship – Silver Medal',
      studentName: 'Priya Sharma',
      description: 'Priya demonstrated remarkable tactical resilience, claiming the national 2nd prize in the Classical Under-1600 category with an unbeaten score of 6.5/8.',
      date: new Date('2024-09-24').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
    {
      title: 'FIDE 1700 Rating Milestone Achieved',
      studentName: 'Rahul Nair',
      description: 'Rahul gained +88 FIDE classical rating points over three consecutive open tournaments, officially crossing the FIDE 1700 benchmark.',
      date: new Date('2024-10-15').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
    {
      title: 'Madurai District Youth Festival 1st Place (6/6 Sweep)',
      studentName: 'Kavin Siddharth',
      description: 'Kavin clinched clean 6 victories in 6 rounds at the Madurai District Youth Championship, securing entry into the state team selection camp.',
      date: new Date('2024-12-05').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
    {
      title: 'Best Female Player Award – All India FIDE Open',
      studentName: 'Ananya Sundaram',
      description: 'Ananya was honored with the Best Female Player trophy at the Coimbatore Open FIDE Tournament, defeating two Candidate Masters.',
      date: new Date('2025-01-18').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
    {
      title: 'State Rapid Chess Olympiad Silver Medallist',
      studentName: 'Rohit Verma',
      description: 'Rohit showcased exemplary endgame technique and clock management, bagging the silver medal in the State Rapid Chess Olympiad.',
      date: new Date('2025-02-02').toISOString(),
      isPublished: true,
      image: defaultMediaId,
    },
  ]

  if (defaultMediaId) {
    for (const ach of sampleAchievements) {
      const existing = await payload.find({
        collection: 'achievements',
        where: { title: { equals: ach.title } },
        limit: 1,
      })

      if (existing.totalDocs === 0) {
        await payload.create({
          collection: 'achievements',
          data: ach as any,
        })
        console.log(`  + Seeded achievement: ${ach.title}`)
      } else {
        console.log(`  ✓ Achievement already exists: ${ach.title}`)
      }
    }
  } else {
    console.log('  ⚠️ Skipping achievements: No media asset available to attach')
  }

  // ====================================================
  // 4. SEED TOURNAMENTS
  // ====================================================
  console.log('\n🏟️ [4/10] Seeding Tournaments & Standings...')
  const tournamentsToSeed = [
    {
      name: 'Academy Winter Championship 2026',
      slug: 'academy-winter-championship-2026',
      category: 'student_tournament',
      type: 'academy_championship',
      format: 'rapid',
      startDate: new Date('2026-02-15').toISOString(),
      endDate: new Date('2026-02-16').toISOString(),
      location: `${academyConfig.name} Main Hall & Lichess Arena`,
      registrationOpen: false,
      maxParticipants: 32,
      entryFee: 200,
      prizePool: 'Trophies, Gold Medals & ₹15,000 Coaching Grants',
      isFeatured: true,
      players: [
        { playerName: 'Arjun Kumar', userRef: arjunUser.id, rating: 1580, score: 5.0, rank: 1, country: 'IND' },
        { playerName: 'Priya Sharma', userRef: priyaUser.id, rating: 1520, score: 4.5, rank: 2, country: 'IND' },
        { playerName: 'Rahul Nair', userRef: rahulUser.id, rating: 1470, score: 4.0, rank: 3, country: 'IND' },
        { playerName: 'Ananya Sundaram', userRef: ananyaUser.id, rating: 1420, score: 3.5, rank: 4, country: 'IND' },
        { playerName: 'Kavin Siddharth', userRef: kavinUser.id, rating: 1390, score: 3.0, rank: 5, country: 'IND' },
        { playerName: 'Rohit Verma', userRef: rohitUser.id, rating: 1310, score: 2.5, rank: 6, country: 'IND' },
      ],
    },
    {
      name: 'Madurai District Rapid Open 2026',
      slug: 'madurai-district-rapid-open-2026',
      category: 'student_tournament',
      type: 'batch_sparring',
      format: 'rapid',
      startDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      endDate: new Date(Date.now() + 8 * 86400000).toISOString(),
      location: 'Fenner Nagar Sports Arena, Madurai',
      registrationOpen: true,
      maxParticipants: 64,
      entryFee: 300,
      prizePool: '₹25,000 Cash Prize Pool + 10 Age-Category Trophies',
      isFeatured: true,
      players: [
        { playerName: 'Arjun Kumar', userRef: arjunUser.id, rating: 1580, score: 0, rank: 1, country: 'IND' },
        { playerName: 'Priya Sharma', userRef: priyaUser.id, rating: 1520, score: 0, rank: 2, country: 'IND' },
      ],
    },
    {
      name: 'Tata Steel Masters 2026',
      slug: 'tata-steel-masters-2026',
      category: 'popular_tournament',
      type: 'super_tournament',
      format: 'classical',
      startDate: new Date('2026-01-16').toISOString(),
      endDate: new Date('2026-02-01').toISOString(),
      location: 'Wijk aan Zee, Netherlands',
      registrationOpen: false,
      prizePool: '€100,000 FIDE Circuit Super-Tournament',
      isFeatured: true,
      players: [
        { playerName: 'Gukesh D', rating: 2794, score: 8.5, rank: 1, country: 'IND' },
        { playerName: 'Ding Liren', rating: 2745, score: 7.0, rank: 2, country: 'CHN' },
        { playerName: 'Alireza Firouzja', rating: 2805, score: 7.0, rank: 3, country: 'FRA' },
      ],
    },
  ]

  const tournamentDocs: Record<string, any> = {}

  for (const t of tournamentsToSeed) {
    const existing = await payload.find({
      collection: 'tournaments',
      where: { slug: { equals: t.slug } },
      limit: 1,
    })

    if (existing.totalDocs === 0) {
      const created = await payload.create({
        collection: 'tournaments',
        data: t as any,
      })
      tournamentDocs[t.slug] = created
      console.log(`  + Seeded tournament: ${t.name}`)
    } else {
      tournamentDocs[t.slug] = existing.docs[0]
      console.log(`  ✓ Tournament already exists: ${t.name}`)
    }
  }

  // ====================================================
  // 5. SEED GAMES FOR GAMES EXPLORER
  // ====================================================
  console.log('\n♟️ [5/10] Seeding Master & Academy Annotated Games...')
  const sampleGames = [
    {
      title: 'GM Gukesh D vs GM Ding Liren (1-0)',
      gameType: 'popular_tournament',
      tournament: tournamentDocs['tata-steel-masters-2026']?.id,
      round: '5',
      datePlayed: new Date('2026-01-20').toISOString(),
      result: '1-0',
      eco: 'E04',
      openingName: 'Catalan Opening: Open Defense',
      white: { name: 'Gukesh D', fideTitle: 'GM', rating: 2794 },
      black: { name: 'Ding Liren', fideTitle: 'GM', rating: 2745 },
      pgn: `[Event "Tata Steel Masters 2026"]
[Site "Wijk aan Zee NED"]
[Date "2026.01.20"]
[Round "5"]
[White "Gukesh D"]
[Black "Ding Liren"]
[Result "1-0"]
[ECO "E04"]

1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. g3 dxc4 5. Bg2 a6 6. O-O Nc6 7. e3 Rb8 8. Nfd2 Qd7 9. Nxc4 b5 10. Ncd2 Bb7 11. Nb3 Bd6 12. Nc3 O-O 13. e4 e5 14. d5 Ne7 15. Bg5 Ne8 16. Na5 Ba8 17. Rc1 h6 18. Be3 f5 19. exf5 Nxf5 20. Ne4 Nxe3 21. fxe3 Rxf1+ 22. Bxf1 Qf7 23. Nc6 Bxc6 24. Rxc6 a5 25. Bh3 Kh8 26. Be6 Qg6 27. Qf3 Nf6 28. Bf5 Qf7 29. Nxd6 cxd6 30. Rxd6 Qc7 31. Rc6 Qd8 32. Be6 e4 33. Qf5 b4 34. d6 a4 35. d7 1-0`,
      isFeatured: true,
    },
    {
      title: 'Garry Kasparov vs Veselin Topalov (1-0) — Kasparov’s Immortal',
      gameType: 'popular_tournament',
      round: '4',
      datePlayed: new Date('1999-01-20').toISOString(),
      result: '1-0',
      eco: 'B07',
      openingName: 'Pirc Defense: Dragon System',
      white: { name: 'Garry Kasparov', fideTitle: 'GM', rating: 2812 },
      black: { name: 'Veselin Topalov', fideTitle: 'GM', rating: 2700 },
      pgn: `[Event "Hoogovens Group A"]
[Site "Wijk aan Zee NED"]
[Date "1999.01.20"]
[Round "4"]
[White "Garry Kasparov"]
[Black "Veselin Topalov"]
[Result "1-0"]
[ECO "B07"]

1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7 1-0`,
      isFeatured: true,
    },
    {
      title: 'Bobby Fischer vs Boris Spassky (1-0) — Match of the Century Game 6',
      gameType: 'popular_tournament',
      round: '6',
      datePlayed: new Date('1972-07-23').toISOString(),
      result: '1-0',
      eco: 'D59',
      openingName: 'Queen’s Gambit Declined: Tartakower Defense',
      white: { name: 'Bobby Fischer', fideTitle: 'GM', rating: 2785 },
      black: { name: 'Boris Spassky', fideTitle: 'GM', rating: 2660 },
      pgn: `[Event "World Championship Match"]
[Site "Reykjavik ISL"]
[Date "1972.07.23"]
[Round "6"]
[White "Bobby Fischer"]
[Black "Boris Spassky"]
[Result "1-0"]
[ECO "D59"]

1. c4 e6 2. Nf3 d5 3. d4 Nf6 4. Nc3 Be7 5. Bg5 O-O 6. e3 h6 7. Bh4 b6 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 12. Qa4 c5 13. Qa3 Rc8 14. Bb5 a6 15. dxc5 bxc5 16. O-O Ra7 17. Be2 Nd7 18. Nd4 Qf8 19. Nxe6 fxe6 20. e4 d4 21. f4 Qe7 22. e5 Rb8 23. Bc4 Kh8 24. Qh3 Nf8 25. b3 a5 26. f5 exf5 27. Rxf5 Nh7 28. Rcf1 Qd8 29. Qg3 Re7 30. h4 Rbb7 31. e6 Rbc7 32. Qe5 Qe8 33. a4 Qd8 34. R1f2 Qe8 35. R2f3 Qd8 36. Bd3 Qe8 37. Qe4 Nf6 38. Rxf6 gxf6 39. Rxf6 Kg8 40. Bc4 Kh8 41. Qf4 1-0`,
      isFeatured: true,
    },
    {
      title: 'Arjun Kumar vs Rahul Nair (1-0) — Academy Winter League',
      gameType: 'student_game',
      tournament: tournamentDocs['academy-winter-championship-2026']?.id,
      round: '3',
      datePlayed: new Date('2026-02-15').toISOString(),
      result: '1-0',
      eco: 'B90',
      openingName: 'Sicilian Defense: Najdorf English Attack',
      white: { name: 'Arjun Kumar', student: arjunUser.id, rating: 1580 },
      black: { name: 'Rahul Nair', student: rahulUser.id, rating: 1470 },
      pgn: `[Event "Academy Winter Championship"]
[Site "Madurai IND"]
[Date "2026.02.15"]
[Round "3"]
[White "Arjun Kumar"]
[Black "Rahul Nair"]
[Result "1-0"]
[ECO "B90"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O Nbd7 11. g4 b5 12. g5 b4 13. Ne2 Ne8 14. f4 a5 15. f5 a4 16. Nbd4 exd4 17. Nxd4 b3 18. Kb1 bxc2+ 19. Nxc2 Bb3 20. axb3 axb3 21. Na3 Ne5 22. h4 Ra4 23. Bd4 Qa8 24. Qe3 Nc7 25. Rh3 Rb8 26. Be2 Bf8 27. h5 Nb5 28. Bxb5 Rxb5 29. g6 Rba5 30. h6 fxg6 31. fxg6 hxg6 32. hxg7 Bxg7 33. Qxb3+ Kf8 34. Rf1+ 1-0`,
      isFeatured: true,
    },
    {
      title: 'Priya Sharma vs Ananya Sundaram (1-0) — Queen’s Gambit Attack',
      gameType: 'student_game',
      tournament: tournamentDocs['academy-winter-championship-2026']?.id,
      round: '4',
      datePlayed: new Date('2026-02-16').toISOString(),
      result: '1-0',
      eco: 'D37',
      openingName: 'Queen’s Gambit Declined: Classical Line',
      white: { name: 'Priya Sharma', student: priyaUser.id, rating: 1520 },
      black: { name: 'Ananya Sundaram', student: ananyaUser.id, rating: 1420 },
      pgn: `[Event "Academy Winter Championship"]
[Site "Madurai IND"]
[Date "2026.02.16"]
[Round "4"]
[White "Priya Sharma"]
[Black "Ananya Sundaram"]
[Result "1-0"]
[ECO "D37"]

1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 Be7 5. Bf4 O-O 6. e3 c5 7. dxc5 Bxc5 8. Qc2 Nc6 9. a3 Qa5 10. O-O-O Be7 11. g4 dxc4 12. Bxc4 e5 13. Bg5 Bxg4 14. Bxf6 Bxf3 15. Bxe7 Nxe7 16. Rd7 Bxh1 17. Rxe7 Qc5 18. Nd5 Bxd5 19. Bxd5 Qxe7 20. Kb1 Rac8 21. Qe4 Rfd8 22. Ka2 b6 23. f4 Rc5 24. Bb3 Re8 25. f5 Qf6 26. h4 h5 27. Qf3 e4 28. Qxh5 Rxf5 29. Qg4 Rf2 1-0`,
      isFeatured: false,
    },
  ]

  let seededGameDoc: any
  for (const g of sampleGames) {
    const existing = await payload.find({
      collection: 'games',
      where: { title: { equals: g.title } },
      limit: 1,
    })

    if (existing.totalDocs === 0) {
      const created = await payload.create({
        collection: 'games',
        data: g as any,
      })
      if (!seededGameDoc) seededGameDoc = created
      console.log(`  + Seeded game: ${g.title}`)
    } else {
      if (!seededGameDoc) seededGameDoc = existing.docs[0]
      console.log(`  ✓ Game already exists: ${g.title}`)
    }
  }

  // ====================================================
  // 6. SEED DAILY PUZZLES
  // ====================================================
  console.log('\n🧩 [6/10] Seeding Realistic Daily Puzzles...')
  const puzzlesToSeed = [
    {
      title: 'Smothered Mate in Two: Philidor’s Legacy',
      puzzleDate: new Date().toISOString(),
      fen: '6k1/5ppp/8/8/8/8/1Q4PP/5q1K w - - 0 1',
      difficulty: 'intermediate',
      theme: 'mating-net',
      rating: 1650,
      solutionPgn: '1. Qb8# 1-0',
      solutionExplanation: 'The black king is hemmed in by its own pawns; checkmate cannot be obstructed.',
    },
    {
      title: 'Greek Gift Bishop Sacrifice (Bxh7+)',
      puzzleDate: new Date(Date.now() - 86400000).toISOString(),
      fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 7',
      difficulty: 'intermediate',
      theme: 'mating-net',
      rating: 1550,
      solutionPgn: '1. Bxh7+ Kxh7 2. Ng5+ Kg8 3. Qh5',
      solutionExplanation: 'Classic kingside devastation. The bishop sacrifice removes the crucial h7 defender.',
    },
    {
      title: 'Decisive Queen Fork on the Central Diagonal',
      puzzleDate: new Date(Date.now() - 2 * 86400000).toISOString(),
      fen: 'r1bqk2r/pppp1ppp/2n5/4p3/2B1n3/2P2N2/PPP2PPP/R1BQK2R w KQkq - 0 6',
      difficulty: 'beginner',
      theme: 'fork',
      rating: 1380,
      solutionPgn: '1. Qd5 Nd6 2. Bb3 O-O',
      solutionExplanation: 'Queen simultaneously threatens checkmate on f7 and wins central material.',
    },
    {
      title: 'Back-Rank Overload Deflection',
      puzzleDate: new Date(Date.now() - 3 * 86400000).toISOString(),
      fen: '3r2k1/5ppp/8/8/8/8/4QPPP/6K1 w - - 0 1',
      difficulty: 'beginner',
      theme: 'back-rank-mate',
      rating: 1420,
      solutionPgn: '1. Qe7 Rf8 2. Qxf8+ Kxf8',
      solutionExplanation: 'Overloading the back rank rook defender.',
    },
    {
      title: 'Absolute Pin on the Long Diagonal',
      puzzleDate: new Date(Date.now() - 4 * 86400000).toISOString(),
      fen: 'r3k2r/pppq1ppp/2np4/2b1p1B1/2B1P1b1/2NP1N2/PPP2PPP/R2Q1RK1 b kq - 0 8',
      difficulty: 'intermediate',
      theme: 'pin',
      rating: 1520,
      solutionPgn: '1... Nd4 2. Nd5 Bxf3 3. gxf3 Qh3',
      solutionExplanation: 'Black exploits the pinned f3 knight to orchestrate an unpreventable checkmating net.',
    },
  ]

  let primePuzzleId: string | undefined
  for (const p of puzzlesToSeed) {
    const existing = await payload.find({
      collection: 'daily-puzzles',
      where: { title: { equals: p.title } },
      limit: 1,
    })

    if (existing.totalDocs === 0) {
      const created = await payload.create({
        collection: 'daily-puzzles',
        data: p as any,
      })
      if (!primePuzzleId) primePuzzleId = created.id
      console.log(`  + Seeded daily puzzle: ${p.title}`)
    } else {
      if (!primePuzzleId) primePuzzleId = existing.docs[0].id
      console.log(`  ✓ Daily puzzle exists: ${p.title}`)
    }
  }

  // ====================================================
  // 7. SEED PUZZLE ATTEMPTS FOR LEADERBOARD
  // ====================================================
  console.log('\n🥇 [7/10] Seeding Leaderboard Puzzle Solves...')
  const existingAttempts = await payload.find({ collection: 'puzzle-attempts', limit: 1 })

  if (existingAttempts.totalDocs < 30 && primePuzzleId) {
    const studentSolves = [
      { user: arjunUser.id, count: 28, baseRating: 1740 },
      { user: priyaUser.id, count: 22, baseRating: 1680 },
      { user: rahulUser.id, count: 18, baseRating: 1590 },
      { user: ananyaUser.id, count: 15, baseRating: 1540 },
      { user: kavinUser.id, count: 12, baseRating: 1480 },
      { user: rohitUser.id, count: 8, baseRating: 1390 },
    ]

    for (const s of studentSolves) {
      for (let i = 0; i < s.count; i++) {
        await payload.create({
          collection: 'puzzle-attempts',
          data: {
            user: s.user,
            puzzle: primePuzzleId,
            solved: true,
            timeMs: 9000 + i * 800,
            ratingBefore: s.baseRating - 10,
            ratingAfter: s.baseRating + i * 2,
            ratingChange: 10,
          },
        })
      }
    }
    console.log('  + Seeded 103 puzzle solves across 6 students for dynamic leaderboard rankings')
  } else {
    console.log('  ✓ Puzzle attempts already seeded')
  }

  // ====================================================
  // 8. SEED BATCHES & ATTENDANCE
  // ====================================================
  console.log('\n📅 [8/10] Seeding Batches & Consistency Attendance...')
  const existingBatches = await payload.find({ collection: 'batches', limit: 1 })
  let activeBatch: any

  if (existingBatches.totalDocs === 0) {
    activeBatch = await payload.create({
      collection: 'batches',
      data: {
        name: 'Master Tactical Cohort (1500+)',
        level: 'intermediate',
        scheduleDays: ['saturday', 'sunday'],
        timing: '10:00 AM - 11:30 AM',
        coaches: [coachUser.id],
        students: [arjunUser.id, priyaUser.id, rahulUser.id],
        isActive: true,
      },
    })
    await payload.create({
      collection: 'batches',
      data: {
        name: 'Foundations of Chess: Novice Track',
        level: 'beginner',
        scheduleDays: ['tuesday', 'thursday'],
        timing: '05:00 PM - 06:30 PM',
        coaches: [coachUser.id],
        students: [ananyaUser.id, kavinUser.id, rohitUser.id],
        isActive: true,
      },
    })
    console.log('  + Created 2 active training batches')
  } else {
    activeBatch = existingBatches.docs[0]
    console.log('  ✓ Batches already exist')
  }

  // Seed Attendance Records for Leaderboard & Attendance Portal
  if (activeBatch) {
    const existingSessions = await payload.find({ collection: 'attendance-sessions', limit: 5 })
    if (existingSessions.totalDocs === 0) {
      const pastSessions = [
        { topic: 'Sicilian Dragon: Yugoslav Attack Dynamics', daysAgo: 2 },
        { topic: 'Lucena & Philidor Rook Endgame Essentials', daysAgo: 5 },
        { topic: 'Candidate Moves & Tactical Calculation Depth', daysAgo: 9 },
        { topic: 'Pawn Structure Flaws: Isolated & Backward Pawns', daysAgo: 12 },
      ]

      for (const s of pastSessions) {
        const sessionDate = new Date(Date.now() - s.daysAgo * 86400000).toISOString()
        const session = await payload.create({
          collection: 'attendance-sessions',
          data: {
            sessionDate,
            batch: activeBatch.id,
            coach: coachUser.id,
            topic: s.topic,
            notes: `Covered ${s.topic}. Interactive tactical solving with all students.`,
          },
        })

        const attendees = [
          { user: arjunUser.id, status: 'present', note: 'Spot on tactical speed' },
          { user: priyaUser.id, status: 'present', note: 'Great positional questions' },
          { user: rahulUser.id, status: s.daysAgo === 5 ? 'late' : 'present', note: 'Active participation' },
        ]

        for (const att of attendees) {
          await payload.create({
            collection: 'attendance-records',
            data: {
              session: session.id,
              student: att.user,
              batch: activeBatch.id,
              sessionDate,
              status: att.status as any,
              remarks: att.note,
            },
          })
        }
      }
      console.log('  + Seeded 4 attendance sessions with 12 student attendance records')
    } else {
      console.log('  ✓ Attendance sessions already exist')
    }
  }

  // ====================================================
  // 9. SEED ONE-ON-ONE SESSIONS & COACH AVAILABILITY
  // ====================================================
  console.log('\n🤝 [9/10] Seeding 1-on-1 Sessions & Coach Availability...')
  const existingAvailability = await payload.find({ collection: 'coach-availability', limit: 1 })

  if (existingAvailability.totalDocs === 0) {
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
    })
    await payload.create({
      collection: 'coach-availability',
      data: {
        coach: coachUser.id,
        scheduleDays: ['wednesday', 'friday'],
        startTime: '17:00',
        endTime: '19:00',
        slotDurationMins: 60,
        isActive: true,
      },
    })
    console.log('  + Seeded coach booking availability schedules')
  }

  const existingOneOnOne = await payload.find({ collection: 'one-on-one-sessions', limit: 1 })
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
    })
    console.log('  + Seeded 1-on-1 private coaching sessions')
  }

  // ====================================================
  // 10. SEED GAME REVIEWS & NOTIFICATIONS
  // ====================================================
  console.log('\n🔔 [10/10] Seeding Game Reviews & Notifications...')
  const existingReviews = await payload.find({ collection: 'game-reviews', limit: 1 })

  if (existingReviews.totalDocs === 0 && seededGameDoc) {
    await payload.create({
      collection: 'game-reviews',
      data: {
        student: arjunUser.id,
        game: seededGameDoc.id,
        requestNote: 'Coach, where did my attack lose momentum after Move 22...Ne5? Could I have played Bxf7+ earlier?',
        status: 'completed',
        assignedCoach: coachUser.id,
        keyMistakes: 'Move 24. Qe3 was passive. 24. f6! completely cracked black’s fortress open.',
        studyPlan: 'Re-watch Module 2 on Decisive Breakthrough Sacrifices.',
      },
    })
    console.log('  + Seeded student game reviews')
  }

  const existingNotifs = await payload.find({
    collection: 'notifications',
    where: { user: { equals: arjunUser.id } },
    limit: 1,
  })

  if (existingNotifs.totalDocs === 0) {
    const notifs = [
      {
        user: arjunUser.id,
        type: 'game-review',
        message: 'Coach FM Maheswaran completed your game review for "Arjun vs Rahul"! Check analysis.',
        link: '/coach/reviews',
        isRead: false,
      },
      {
        user: arjunUser.id,
        type: 'tournament',
        message: 'Madurai District Rapid Open 2026 registration is live! Check current pairings.',
        link: '/tournaments/madurai-district-rapid-open-2026',
        isRead: false,
      },
      {
        user: arjunUser.id,
        type: 'attendance',
        message: 'Attendance recorded: Present for Batch "Master Tactical Cohort". Your streak is 4 sessions!',
        link: '/attendance',
        isRead: false,
      },
    ]

    for (const n of notifs) {
      await payload.create({
        collection: 'notifications',
        data: n as any,
      })
    }
    console.log('  + Seeded 3 student notifications for Arjun')
  }

  console.log('\n==================================================')
  console.log('🎉 COMPREHENSIVE REALISTIC DEMO DATA POPULATED!')
  console.log('==================================================')
  console.log('Demo Credentials for Testing:')
  console.log('  • Admin:   admin@maduraichess.com      / ChessAdmin@2026')
  console.log('  • Coach:   coach.maheswaran@chess.com  / CoachFide@2026')
  console.log('  • Student: arjun.kumar@gmail.com       / Student@2026 (Advanced Plan)')
  console.log('  • Student: priya.sharma@gmail.com      / Student@2026 (Intermediate Plan)')
  console.log('  • Free:    rohit.verma@gmail.com       / Student@2026 (Free Tier)')
  console.log('==================================================\n')
  process.exit(0)
}

seedComprehensiveDemo().catch((err) => {
  console.error('❌ Error during comprehensive demo seeding:', err)
  process.exit(1)
})
