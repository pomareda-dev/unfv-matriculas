import 'server-only'

import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { ROLE_HOME } from './access'
import { getSessionUser, type SessionUser } from './session'

/**
 * Server-side role guard for area layouts (S3). Anonymous users go to
 * /login; a signed-in user with the wrong role is redirected to their
 * own area home (S4: "roles incorrectos redirigen").
 */
export async function requireRole(area: UserRole): Promise<SessionUser> {
  const user = await getSessionUser()

  if (user === null) {
    redirect('/login')
  }

  if (user.role !== area) {
    redirect(ROLE_HOME[user.role])
  }

  return user
}
