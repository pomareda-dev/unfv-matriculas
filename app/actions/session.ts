'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { DEMO_ROLE_COOKIE } from '@/app/lib/auth-constants'

/**
 * F0 demo stub: set the selected role cookie. Real login arrives in F1.
 */
export async function selectDemoRole(formData: FormData): Promise<void> {
  const role = formData.get('role')
  if (
    typeof role !== 'string' ||
    !(Object.values(UserRole) as string[]).includes(role)
  ) {
    redirect('/login?error=rol-invalido')
  }

  const store = await cookies()
  store.set(DEMO_ROLE_COOKIE, role, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8, // 8h demo session
  })

  redirect('/')
}

/** F0 demo stub: clear the role cookie (logout). */
export async function clearDemoRole(): Promise<void> {
  const store = await cookies()
  store.delete(DEMO_ROLE_COOKIE)
  redirect('/login')
}
