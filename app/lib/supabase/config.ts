/**
 * Valores de conexión de Supabase compartidos por el proxy y el código de servidor.
 * Sin imports de `server-only` para que proxy.ts también pueda usarlo.
 *
 * Variables de entorno requeridas (ver odd/tasks/f1-autenticacion-usuarios.md, S10):
 *   NEXT_PUBLIC_SUPABASE_URL       — local: http://127.0.0.1:54321
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY  — clave publishable/anon de `supabase status`
 *   SUPABASE_SERVICE_ROLE_KEY      — clave secreta, solo servidor (seed + Admin API)
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''

export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export function assertSupabaseEnv(): void {
  if (SUPABASE_URL === '' || SUPABASE_ANON_KEY === '') {
    throw new Error(
      'Faltan las variables de entorno de Supabase: NEXT_PUBLIC_SUPABASE_URL y ' +
        'NEXT_PUBLIC_SUPABASE_ANON_KEY. Obtén los valores con `supabase status` y agrégalos a .env.',
    )
  }
}
