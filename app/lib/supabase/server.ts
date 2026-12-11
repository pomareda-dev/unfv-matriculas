import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { assertSupabaseEnv, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

/**
 * Cliente de Supabase para server components y server actions.
 * La lectura y escritura de cookies pasa por next/headers, así los tokens de
 * sesión que se fijan en una server action (login/logout) persisten en la response.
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
          // Los server components solo pueden leer cookies; el proxy y las
          // server actions renuevan los tokens. Ignorar el error aquí sigue la
          // documentación de @supabase/ssr.
        }
      },
    },
  })
}
