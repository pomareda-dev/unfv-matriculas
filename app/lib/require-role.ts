import 'server-only'

import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { ROLE_HOME } from './access'
import { getSessionUser, type SessionUser } from './session'

/**
 * Guarda de rol del lado del servidor para los layouts de área (S3). Los
 * usuarios anónimos van a /login; un usuario con sesión y rol incorrecto se
 * redirige a la home de su propia área (S4: «roles incorrectos redirigen»).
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
