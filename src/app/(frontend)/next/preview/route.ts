import { getPayload } from 'payload'

import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

import configPromise from '@payload-config'

export async function GET(req: NextRequest): Promise<Response> {
  const { searchParams } = new URL(req.url)

  const path = searchParams.get('path')
  const collection = searchParams.get('collection')
  const slug = searchParams.get('slug')
  const previewSecret = searchParams.get('previewSecret')

  if (!process.env.PREVIEW_SECRET || previewSecret !== process.env.PREVIEW_SECRET) {
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  if (!path || slug === null || (collection !== 'pages' && collection !== 'posts')) {
    return new Response('Insufficient search params', { status: 404 })
  }

  const expectedPath = collection === 'posts' ? `/posts/${slug}` : `/${slug}`
  if (
    path !== expectedPath ||
    !/^\/(?:posts\/)?[a-zA-Z0-9_%.-]*$/.test(path) ||
    slug === '.' ||
    slug === '..'
  ) {
    return new Response('Invalid preview path', { status: 400 })
  }

  const payload = await getPayload({ config: configPromise })
  let user

  try {
    const auth = await payload.auth({ headers: req.headers })
    user = auth.user
  } catch (error) {
    payload.logger.error({ err: error }, 'Error verifying token for live preview')
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  const draft = await draftMode()

  if (!user?.roles?.includes('admin')) {
    draft.disable()
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  draft.enable()

  redirect(path)
}
