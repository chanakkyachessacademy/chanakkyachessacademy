import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { searchPlugin } from '@payloadcms/plugin-search'
import { Plugin } from 'payload'
import { revalidateRedirects } from '@/hooks/revalidateRedirects'
import { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { searchFields } from '@/search/fieldOverrides'
import { beforeSyncWithSearch } from '@/search/beforeSync'
import { s3Storage } from '@payloadcms/storage-s3'
import { Page, Post } from '@/payload-types'
import { getServerSideURL } from '@/utilities/getURL'
import { isAdmin } from '@/access/user-access'
import { academyConfig } from '@/config/academy.config'

const generateTitle: GenerateTitle<Post | Page> = ({ doc }) => {
  return doc?.title ? `${doc.title} | ${academyConfig.name}` : academyConfig.name
}

const generateURL: GenerateURL<Post | Page> = ({ doc }) => {
  const url = getServerSideURL()

  return doc?.slug ? `${url}/${doc.slug}` : url
}

const requiredEnv = (key: string) => {
  const value = process.env[key]
  if (!value) throw new Error(`${key} is required`)
  return value
}

export const plugins: Plugin[] = [
  redirectsPlugin({
    collections: ['pages', 'posts'],
    overrides: {
      access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
      // @ts-expect-error - This is a valid override, mapped fields don't resolve to the same type
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'from') {
            return {
              ...field,
              admin: {
                description: 'You will need to rebuild the website when changing this field.',
              },
            }
          }
          return field
        })
      },
      hooks: {
        afterChange: [revalidateRedirects],
      },
    },
  }),
  nestedDocsPlugin({
    collections: ['categories'],
    generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
  }),
  seoPlugin({
    generateTitle,
    generateURL,
  }),
  formBuilderPlugin({
    fields: {
      payment: false,
    },
    formSubmissionOverrides: {
      access: { read: isAdmin, delete: isAdmin },
    },
    formOverrides: {
      access: { create: isAdmin, update: isAdmin, delete: isAdmin },
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'confirmationMessage') {
            return {
              ...field,
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    FixedToolbarFeature(),
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                  ]
                },
              }),
            }
          }
          return field
        })
      },
    },
  }),
  searchPlugin({
    collections: ['posts'],
    beforeSync: beforeSyncWithSearch,
    searchOverrides: {
      access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
      fields: ({ defaultFields }) => {
        return [...defaultFields, ...searchFields]
      },
    },
  }),
  ...(process.env.S3_BUCKET
    ? [
        s3Storage({
          collections: {
            media: {
              prefix: 'media',
              ...(process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL
                ? {
                    generateFileURL: ({ filename, prefix = '' }) => {
                      const baseUrl = (process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL || '').replace(/\/$/, '')
                      const filePath = [prefix, filename].filter(Boolean).join('/')
                      return `${baseUrl}/${filePath}`
                    },
                  }
                : {}),
            },
          },
          bucket: requiredEnv('S3_BUCKET'),
          config: {
            credentials: {
              accessKeyId: requiredEnv('S3_ACCESS_KEY_ID'),
              secretAccessKey: requiredEnv('S3_SECRET_ACCESS_KEY'),
            },
            region: process.env.S3_REGION || 'auto',
            endpoint: process.env.S3_ENDPOINT,
            forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
          },
        }),
      ]
    : []),
]
