const SITE_URL = process.env.VERCEL_ENV === 'production'
  ? 'https://www.chanakkyachessacademy.in'
  : process.env.NEXT_PUBLIC_SERVER_URL || 'https://www.chanakkyachessacademy.in'

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE_URL,
  generateRobotsTxt: true,
  additionalPaths: async () => ['/', '/branches', '/coaches', '/contact', '/courses', '/puzzles', '/fen-converter', '/plans', '/events', '/video-classes', '/achievements'].map(loc => ({loc})),
  exclude: [
    '/posts-sitemap.xml', '/pages-sitemap.xml', '/api/*', '/routes/*', '/next/*',
    '/admin', '/admin/*', '/coach', '/coach/*', '/dashboard', '/dashboard/*', '/test-guide', '/test-guide/*',
    '/attendance', '/book-session', '/branch-management', '/classrooms', '/classrooms/*',
    '/fees', '/guardian', '/quizzes', '/quizzes/*', '/games', '/games/*', '/play', '/play/*', '/tournaments', '/tournaments/*',
    '/login', '/register', '/forgot-password', '/reset-password',
  ],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/*', '/api/*', '/next/*'],
      },
    ],
    additionalSitemaps: [`${SITE_URL}/pages-sitemap.xml`, `${SITE_URL}/posts-sitemap.xml`],
  },
}
