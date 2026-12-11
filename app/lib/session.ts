import 'server-only'

import { cache } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from './db'
import { createSupabaseServerClient } from './supabase/server'

/**
 * Real session (F1): the Supabase Auth user validated against the
 * `app_user` table, which is the single source of truth for roles.
 * An auth user without an active app_user row has no access.
 */

export type SessionUser = {
  id: number
  authUserId: string
  email: string
  role: UserRole
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient()

  // getUser() revalidates the JWT with the auth server (no trusted cookie).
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
