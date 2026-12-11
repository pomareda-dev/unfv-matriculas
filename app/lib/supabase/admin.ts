import 'server-only'

import { createClient } from '@supabase/supabase-js'

/**
 * Cliente de Supabase con la service role key, solo para server actions de
 * ADMIN (gestión de usuarios, RF-12). Nunca se importa desde componentes de
 * cliente: la clave secreta omite RLS.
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
