import 'server-only'

import { cache } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from './db'
import { createSupabaseServerClient } from './supabase/server'

/**
 * Sesión real (F1): el usuario de Supabase Auth validado contra la tabla
 * `app_user`, que es la única fuente de verdad de los roles. Un usuario auth
 * sin fila activa en app_user no tiene acceso.
 */

export type SessionUser = {
  id: number
  authUserId: string
  email: string
  role: UserRole
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient()

  // getUser() revalida el JWT contra el servidor de auth (no confía en la cookie).
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user === null) return null

  const appUser = await prisma.appUser.findUnique({
    where: { authUserId: user.id },
  })
  if (appUser === null || !appUser.active) return null

  return {
    id: Number(appUser.id),
    authUserId: appUser.authUserId ?? '',
    email: appUser.email,
    role: appUser.role,
  }
})
