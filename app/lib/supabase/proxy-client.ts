import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { assertSupabaseEnv, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

/**
 * Cliente de Supabase para proxy.ts (convención de archivos de Next 16).
 * Lee las cookies de la request entrante y escribe los tokens renovados
 * sobre la response saliente, según el patrón de middleware de @supabase/ssr.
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

  // Quien llama debe leer getResponse() DESPUÉS de esperar las llamadas de auth (setAll de arriba)
  return { client, getResponse: () => response }
}
