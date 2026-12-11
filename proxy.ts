import { NextResponse, type NextRequest } from 'next/server'

import { DEMO_ROLE_COOKIE } from '@/app/lib/auth-constants'

// F0 stub: everything outside these paths requires a demo role cookie.
// Real Supabase Auth session check arrives in F1.
const PUBLIC_PATHS = ['/', '/login']

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next()
  }

  const role = request.cookies.get(DEMO_ROLE_COOKIE)?.value
  if (role === undefined) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  // All routes except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
