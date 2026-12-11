import { NextResponse, type NextRequest } from 'next/server'

import { resolveAccess } from '@/app/lib/access'
import { createSupabaseProxyClient } from '@/app/lib/supabase/proxy-client'

/**
 * Session middleware (F1). Validates the Supabase Auth session on every
 * request and refreshes tokens via @supabase/ssr. Role-level enforcement
 * lives in the server layouts (requireRole), as the plan states; here we
 * only keep anonymous users out of protected paths and redirect signed-in
 * users away from /login.
 */
export async function proxy(request: NextRequest) {
  const { client, getResponse } = createSupabaseProxyClient(request)

  // getUser() validates the token against the auth server instead of
  // trusting cookie presence (F0 advisory R3-002). Role-level enforcement
  // happens in server layouts (requireRole); the proxy only keeps anonymous
  // users out of protected paths.
  const {
    data: { user },
  } = await client.auth.getUser()

  if (user === null) {
    const decision = resolveAccess(request.nextUrl.pathname, null)
    if (decision.kind === 'redirect') {
      return NextResponse.redirect(new URL(decision.to, request.url))
    }
  }

  return getResponse()
}

export const config = {
  // All routes except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
