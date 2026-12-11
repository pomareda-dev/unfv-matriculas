import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { assertSupabaseEnv, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

/**
 * Supabase client for proxy.ts (Next 16 file convention).
 * Reads cookies from the incoming request and writes refreshed tokens
 * onto the outgoing response, per the @supabase/ssr middleware pattern.
 */
export function createSupabaseProxyClient(request: NextRequest) {
  assertSupabaseEnv()
  let response = NextResponse.next({ request })

  const client = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  // Callers must read getResponse() AFTER awaiting auth calls: setAll above
  return { client, getResponse: () => response }
}
