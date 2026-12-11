import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { assertSupabaseEnv, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

/**
 * Supabase client for server components and server actions.
 * Cookie reads and writes go through next/headers, so session tokens
 * set during a server action (login/logout) persist on the response.
 */
export async function createSupabaseServerClient() {
  assertSupabaseEnv()
  const cookieStore = await cookies()

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Server components can only read cookies; the proxy and server
          // actions refresh tokens. Swallowing here matches @supabase/ssr docs.
        }
      },
    },
  })
}
