const SITE_URL =
  process.env.NEXT_PUBLIC_SERVER_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://www.maheswaranchessschool.in')

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE_URL,
  generateRobotsTxt: true,
  additionalPaths: async () => ['/', '/games', '/puzzles', '/fen-converter', '/plans', '/tournaments', '/video-classes', '/achievements'].map(loc => ({loc})),
  exclude: [
    '/posts-sitemap.xml', '/pages-sitemap.xml', '/api/*', '/routes/*', '/next/*',
    '/admin', '/admin/*', '/coach', '/coach/*', '/dashboard', '/dashboard/*', '/test-guide', '/test-guide/*',
    '/attendance', '/book-session', '/branch-management', '/classrooms', '/classrooms/*',
    '/fees', '/guardian', '/quizzes', '/quizzes/*', '/games/external', '/play/simuls/*',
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
