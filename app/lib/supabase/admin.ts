import 'server-only'

import { createClient } from '@supabase/supabase-js'

/**
 * Supabase client with the service role key, for ADMIN server actions only
 * (user management, RF-12). Never import from client components: the
 * secret key bypasses RLS.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''

  if (url === '' || serviceKey === '') {
    throw new Error(
      'Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY. ' +
        'Obtené los valores con `supabase status` y agregalas a .env.',
    )
  }

  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
