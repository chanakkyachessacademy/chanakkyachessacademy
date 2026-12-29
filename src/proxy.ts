import { NextResponse, type NextRequest } from 'next/server'
import { isAdminOperationPath } from '@/lib/portal'

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (isAdminOperationPath(pathname) && !request.cookies.get('payload-token')?.value) {
    const signIn = new URL('/admin/login', request.url)
    signIn.searchParams.set('redirect', pathname + search)
    return NextResponse.redirect(signIn)
  }
  const headers = new Headers(request.headers)
  headers.set('x-academy-portal-path', pathname + search)
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/management/:path*', '/dashboard/:path*', '/coach/:path*', '/admin/:path*'] }
