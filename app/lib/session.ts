import 'server-only'

import { cache } from 'react'
import { cookies } from 'next/headers'

import { UserRole } from '@/app/generated/prisma/enums'

import { DEMO_ROLE_COOKIE } from './auth-constants'

export { DEMO_ROLE_COOKIE }

/**
 * F0 demo stub — real Supabase Auth session arrives in F1.
 * The dev cookie stores the selected role; no database involved.
 */

export type SessionUser = {
  id: number
  email: string
  name: string
  role: UserRole
}

// Emails match the planned demo seed (docs/planificacion/02-modelo-datos.md §6).
const DEMO_USERS: Record<UserRole, SessionUser> = {
  [UserRole.STUDENT]: {
    id: 1,
    email: 'estudiante@demo',
    name: 'Estudiante Demo',
    role: UserRole.STUDENT,
  },
  [UserRole.REGISTRAR]: {
    id: 2,
    email: 'registros@demo',
    name: 'Registraduría Demo',
    role: UserRole.REGISTRAR,
  },
  [UserRole.ACADEMIC]: {
    id: 3,
    email: 'academico@demo',
    name: 'Académico Demo',
    role: UserRole.ACADEMIC,
  },
  [UserRole.TREASURY]: {
    id: 4,
    email: 'tesoreria@demo',
    name: 'Tesorería Demo',
    role: UserRole.TREASURY,
  },
  [UserRole.ADMIN]: {
    id: 5,
    email: 'admin@demo',
    name: 'Administrador Demo',
    role: UserRole.ADMIN,
  },
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const role = (await cookies()).get(DEMO_ROLE_COOKIE)?.value
  if (role === undefined || !(role in DEMO_USERS)) return null
  return DEMO_USERS[role as UserRole]
})
