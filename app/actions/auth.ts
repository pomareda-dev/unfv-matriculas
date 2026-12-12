'use server'

import { redirect } from 'next/navigation'

import { ROLE_HOME } from '@/app/lib/access'
import { prisma } from '@/app/lib/db'
import { createSupabaseServerClient } from '@/app/lib/supabase/server'

export type LoginState = { error: string }

/**
 * Email/password sign-in (RF-01). A valid Supabase Auth session alone is
 * not enough: the user must also have an active `app_user` row with a
 * role, or the login is rolled back (auth-only accounts have no place
 * to land in the system).
 */
export async function signIn(
  _prevState: LoginState | null,
  formData: FormData,
): Promise<LoginState | null> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (email === '' || password === '') {
    return { error: 'Ingresa tu correo y contraseña.' }
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error !== null || data.user === null) {
    return { error: 'Credenciales no válidas. Revisa tu correo y contraseña.' }
  }

  const appUser = await prisma.appUser.findUnique({
    where: { authUserId: data.user.id },
  })

  if (appUser === null || !appUser.active) {
    // Undo the session: an account without an active role cannot enter.
    await supabase.auth.signOut()
    return {
      error:
        'Tu cuenta no tiene un rol activo asignado. Contacta al administrador.',
    }
  }

  // Each role lands in its own area (F1 deliverable).
  redirect(ROLE_HOME[appUser.role])
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient()
  await supabase.auth.signOut()
  redirect('/login')
}
