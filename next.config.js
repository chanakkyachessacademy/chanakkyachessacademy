import { withPayload } from '@payloadcms/next/withPayload'

import redirects from './redirects.js'

const callOrigins = [
  /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(process.env.CLASSROOM_VIDEO_ORIGIN || '') && process.env.CLASSROOM_VIDEO_ORIGIN,
  /^https:\/\/[a-z0-9-]+\.daily\.co$/.test(process.env.CLASSROOM_DAILY_ORIGIN || '') && process.env.CLASSROOM_DAILY_ORIGIN,
].filter(Boolean).map(origin => '"' + origin + '"').join(' ')

const storageBase = process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL
const storagePatterns = []

if (storageBase) {
  const url = new URL(storageBase)
  const path = url.pathname.replace(/\/$/, '')
  storagePatterns.push({
    protocol: url.protocol === 'https:' ? 'https' : 'http',
    hostname: url.hostname,
    port: url.port,
    pathname: `${path}/media/**`,
  })
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.VERCEL_ENV === 'production'
    ? { env: { NEXT_PUBLIC_SERVER_URL: 'https://www.chanakkyachessacademy.in' } }
    : {}),
  distDir: process.env.QA_CLIENT_DEMO === '1' ? process.env.QA_CLIENT_DIST_DIR || '.next/client-demo' : '.next',
  outputFileTracingIncludes: { '/api/**': ['./node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.*'] },
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    formats: ['image/webp'],
    minimumCacheTTL: 14400,
    maximumRedirects: 0,
    localPatterns: [
      { pathname: '/images/**', search: '' },
      { pathname: '/logo/**', search: '' },
      { pathname: '/_next/static/media/**', search: '' },
      { pathname: '/media/**' },
      { pathname: '/api/media/file/**' },
    ],
    remotePatterns: [
      { protocol: 'https', hostname: 'img.youtube.com', port: '', pathname: '/vi/**', search: '' },
      { protocol: 'https', hostname: 'i.ytimg.com', port: '', pathname: '/vi/**', search: '' },
      ...storagePatterns,
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion', 'date-fns'],
  },
  headers: async () => [
    ...(process.env.VERCEL_ENV === 'preview' || process.env.QA_CLIENT_DEMO === '1'
      ? ['/:path*']
      : ['admin', 'api', 'dashboard', 'coach', 'management', 'login', 'register',
          'forgot-password', 'reset-password', 'test-guide', 'leaderboard', 'attendance', 'branch-management',
          'classrooms', 'games', 'play', 'tournaments', 'search', 'no-access']
          .map(route => '/' + route + '/:path*')
    ).map(source => ({ source, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })),
    {
      // Stable filenames require periodic revalidation.
      source: '/stockfish/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=86400, stale-while-revalidate=604800',
        },
      ],
    },
    {
      // Cache public assets with stable filenames.
      source: '/(media|images)/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=86400, stale-while-revalidate=604800',
        },
      ],
    },
    {
      // Cache Payload media API responses with revalidation so re-uploaded filenames and recovered 404s refresh cleanly.
      source: '/api/media/file/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=3600, stale-while-revalidate=86400',
        },
      ],
    },
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-DNS-Prefetch-Control',
          value: 'on',
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
        },
        {
          key: 'X-Frame-Options',
          value: 'SAMEORIGIN',
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin',
        },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=()',
        },
      ],
    },
    ...(callOrigins ? ['/dashboard/classrooms/:id', '/coach/classrooms/:id'].map((source) => ({
      source,
      headers: [{
        key: 'Permissions-Policy',
        value: `camera=(self ${callOrigins}), microphone=(self ${callOrigins}), geolocation=()`,
      }],
    })) : []),
  ],
  redirects,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
