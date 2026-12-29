import { DEMO_MEDIA_MANIFEST } from '../endpoints/seed/demo-media-manifest'
import type { CollectionConfig } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { anyone } from '../access/anyone'
import { isAdmin } from '../access/user-access'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const webp = { format: 'webp' as const, options: { quality: 85 } }

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Content & Media',
  },
  folders: true,
  hooks: {
    afterRead: [
      ({ doc }) => {
        // Vercel has the bundled originals but no persistent local upload directory.
        if (!process.env.VERCEL || process.env.S3_BUCKET || !doc.filename) return doc
        const original = doc.filename.replace(/-\d+\.webp$/, '.webp')
        const asset = DEMO_MEDIA_MANIFEST.find(
          ({ file, alt }) => alt === doc.alt && file === 'public/images/demo/' + original,
        )
        if (!asset) return doc
        const url = asset.file.slice('public'.length)
        return { ...doc, url, sizes: {}, thumbnailURL: url }
      },
    ],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: anyone,
    update: isAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      //required: true,
    },
    {
      name: 'caption',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
    },
  ],
  upload: {
    // Upload to the public/media directory in Next.js making them publicly accessible even outside of Payload
    staticDir: path.resolve(dirname, process.env.QA_CLIENT_DEMO === '1'
      ? '../../test-results/client-demo/media'
      : '../../public/media'),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    pasteURL: false,
    constructorOptions: { limitInputPixels: 25_000_000 },
    resizeOptions: { width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true },
    formatOptions: webp,
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/gif',
    ],
    imageSizes: [
      {
        name: 'thumbnail',
        formatOptions: webp,
        width: 300,
      },
      {
        name: 'small',
        formatOptions: webp,
        width: 600,
      },
      {
        name: 'medium',
        formatOptions: webp,
        width: 900,
      },
      {
        name: 'large',
        formatOptions: webp,
        width: 1400,
      },
      {
        name: 'og',
        formatOptions: webp,
        width: 1200,
        height: 630,
        crop: 'center',
      },
    ],
  },
}
