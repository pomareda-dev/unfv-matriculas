/**
 * Supabase connection values shared by the proxy and server code.
 * Kept free of `server-only` imports so proxy.ts can use it too.
 *
 * Required environment variables (see odd/tasks/f1-autenticacion-usuarios.md, S10):
 *   NEXT_PUBLIC_SUPABASE_URL       — local: http://127.0.0.1:54321
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY  — publishable/anon key from `supabase status`
 *   SUPABASE_SERVICE_ROLE_KEY      — secret key, server-only (seed + admin API)
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''

export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export function assertSupabaseEnv(): void {
  if (SUPABASE_URL === '' || SUPABASE_ANON_KEY === '') {
    throw new Error(
      'Faltan las variables de entorno de Supabase: NEXT_PUBLIC_SUPABASE_URL y ' +
        'NEXT_PUBLIC_SUPABASE_ANON_KEY. Obtenlas con `supabase status` y agregalas a .env.',
    )
  }
}
