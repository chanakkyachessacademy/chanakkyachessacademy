import {SharedPuzzles} from './collections/SharedPuzzles'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import sharp from 'sharp'
import path from 'path'
import { buildConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { Certificates } from './collections/Certificates'
import { StarterSolves } from './collections/StarterSolves'
import { Worksheets } from './collections/Worksheets'
import { Coaches } from './collections/Coaches'
import { Achievements } from './collections/Achievements'
import { Contact } from './collections/Contact'
import { DailyPuzzles } from './collections/DailyPuzzles'
import { VideoClasses } from './collections/VideoClasses'
import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Users } from './collections/Users'
import { Homework, HomeworkContent } from './collections/Homework'
import { Quizzes } from './collections/Quizzes'
import { QuizAttempts } from './collections/QuizAttempts'
import { Classrooms } from './collections/Classrooms'
import { Simuls } from './collections/Simuls'
import { Branches } from './collections/Branches'
import { AcademyFees } from './collections/AcademyFees'
import { ExternalGameArchives } from './collections/ExternalGameArchives'
import { OpeningStudies, OpeningScores } from './collections/OpeningStudies'
import { AcademyFeeSchedules } from './collections/AcademyFeeSchedules'
import { GuardianReports } from './collections/GuardianReports'
import { AcademyBranding } from './globals/AcademyBranding'
import { AcademyCheckoutOrders } from './collections/AcademyCheckoutOrders'
import { Batches } from './collections/Batches'
import { AttendanceSessions } from './collections/AttendanceSessions'
import { AttendanceRecords } from './collections/AttendanceRecords'
import { AttendanceOperations } from './collections/AttendanceOperations'
import { AttendanceLeaveRequests } from './collections/AttendanceLeaveRequests'
import { Tournaments } from './collections/Tournaments'
import { Games } from './collections/Games'
import { Courses } from './collections/Courses'
import { CourseEnrolments } from './collections/CourseEnrolments'
import { Progress } from './collections/Progress'
import { PuzzleAttempts } from './collections/PuzzleAttempts'
import { GameReviews } from './collections/GameReviews'
import { Notifications } from './collections/Notifications'
import { OneOnOneSessions } from './collections/OneOnOneSessions'
import { CoachAvailability } from './collections/CoachAvailability'
import { OnlineGames } from './collections/OnlineGames'
import { AuditLogs } from './collections/AuditLogs'
import { WhatsAppFeeReminders } from './collections/WhatsAppFeeReminders'
import { WhatsAppFeeOptOuts } from './collections/WhatsAppFeeOptOuts'
import { Payments } from './collections/Payments'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { AISettings } from './globals/AISettings'
import { PaymentSettings } from './globals/PaymentSettings'
import { WhatsAppFeeSettings } from './globals/WhatsAppFeeSettings'
import { academyConfig } from './config/academy.config'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { qaMailCapture, qaMailCaptureEnabled } from './utilities/qaMailCapture'
import { resendAdapter } from '@payloadcms/email-resend'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    meta: {
      titleSuffix: ` - ${academyConfig.name}`,
      icons: {
        icon: academyConfig.branding.favicon || '/favicon.ico',
        apple: '/logo/coach-192.png',
      },
    },
    components: {
      // The `BeforeLogin` component renders a message that you see while logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeLogin: ['@/components/BeforeLogin'],
      // The `BeforeDashboard` component renders the 'welcome' block that you see after logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeDashboard: ['@/components/BeforeDashboard'],
      afterNavLinks: ['@/components/academy/admin-navigation#AdminNavigation'],
      views: {
        puzzleLibrary: { Component: '@/components/academy/admin-operations#AdminPuzzleLibrary', path: '/puzzle-library' },
        studentMemberships: { Component: '@/components/academy/admin-operations#AdminStudentMemberships', path: '/student-memberships' },
        branchSchedules: { Component: '@/components/academy/admin-operations#AdminBranchSchedules', path: '/branch-schedules' },
        tournamentPairings: { Component: '@/components/academy/admin-operations#AdminTournamentPairings', path: '/tournament-pairings' },
        exhibitions: { Component: '@/components/academy/admin-operations#AdminExhibitions', path: '/exhibitions' },
        aiTools: { Component: '@/components/academy/admin-operations#AdminAiTools', path: '/ai-tools' },
        whatsappFeeReminders: { Component: '@/components/academy/admin-operations#AdminWhatsAppFeeReminders', path: '/whatsapp-fee-reminders' },
      },
      graphics: {
        Logo: '@/components/Logo/Logo#Logo',
        Icon: '@/components/Logo/Icon#Icon',
      },
    },
    importMap: {
      ...(process.env.QA_CLIENT_DEMO === '1' ? { autoGenerate: false } : {}),
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
    ...(process.env.PAYLOAD_DISABLE_TRANSACTIONS === '1' ? { transactionOptions: false as const } : {}),
    connectOptions: {
      maxPoolSize: 10, // Cost optimization: prevent connection exhaustion on MongoDB Atlas M0 free tier (limit 500)
      serverSelectionTimeoutMS: 30000,
    },
  }),
  collections: [
    // Academy & Students
    Users,
    Branches,
    Batches,
    Classrooms,
    GuardianReports,
    SharedPuzzles,
    HomeworkContent,
    Homework,
    AttendanceSessions,
    AttendanceRecords,
    AttendanceOperations,
    AttendanceLeaveRequests,
    OneOnOneSessions,
    CoachAvailability,
    Progress,
    CourseEnrolments,

    // Chess & Learning
    Courses,
    VideoClasses,
    DailyPuzzles,
    PuzzleAttempts,
    Quizzes,
    QuizAttempts,
    Tournaments,
    Simuls,
    Games,
    ExternalGameArchives,
    OpeningStudies,
    OpeningScores,
    OnlineGames,
    GameReviews,

    // Content & Media
    Pages,
    Posts,
    Categories,
    Achievements,
    Coaches,
    Worksheets,
    StarterSolves,
    Certificates,
    Media,

    // Communications & Logs
    Contact,
    Notifications,
    AuditLogs,
    WhatsAppFeeReminders,
    WhatsAppFeeOptOuts,

    // Academy Admin
    Payments,
    AcademyFees,
    AcademyFeeSchedules,
    AcademyCheckoutOrders,
  ],
  cors: [getServerSideURL()],
  csrf: [getServerSideURL()],
  upload: {
    abortOnLimit: true,
    requestSizeLimit: 4_500_000,
    limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  },
  graphQL: { disablePlaygroundInProduction: true, disableIntrospectionInProduction: true },
  globals: [Header, Footer, AISettings, PaymentSettings, AcademyBranding, WhatsAppFeeSettings],
  plugins,
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  email: qaMailCaptureEnabled()
    ? qaMailCapture
    : process.env.RESEND_API_KEY
    ? resendAdapter({
        defaultFromAddress: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
        defaultFromName: process.env.RESEND_FROM_NAME || academyConfig.name,
        apiKey: process.env.RESEND_API_KEY,
      })
    : undefined,
  typescript: {
    ...(process.env.QA_CLIENT_DEMO === '1' ? { autoGenerate: false } : {}),
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        if (req.user?.roles?.includes('admin')) return true

        // If there is no logged in user, then check
        // for the Vercel Cron secret to be present as an
        // Authorization header:
        const authHeader = req.headers.get('authorization')
        return Boolean(process.env.CRON_SECRET) && authHeader === `Bearer ${process.env.CRON_SECRET}`
      },
    },
    tasks: [],
  },
})
