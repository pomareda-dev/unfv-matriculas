import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UserRole } from '@/app/generated/prisma/enums'

const mocks = vi.hoisted(() => ({
  supabaseAuth: { getUser: vi.fn() },
  appUserFindUnique: vi.fn(),
}))

// getSessionUser must not touch next/headers or the network directly;
// both dependencies are replaced with in-memory fakes.
vi.mock('@/app/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: mocks.supabaseAuth,
  })),
}))

vi.mock('@/app/lib/db', () => ({
  prisma: { appUser: { findUnique: mocks.appUserFindUnique } },
}))

import { getSessionUser } from '../session'

const AUTH_USER_ID = '00000000-0000-4000-8000-000000000001'

function authUser() {
  return { id: AUTH_USER_ID, email: 'estudiante@demo' }
}

function appUser(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(10),
    authUserId: AUTH_USER_ID,
    email: 'estudiante@demo',
    role: UserRole.STUDENT,
    active: true,
    ...overrides,
  }
}

describe('getSessionUser (F1 real session)', () => {
  beforeEach(() => {
    mocks.supabaseAuth.getUser.mockReset()
    mocks.appUserFindUnique.mockReset()
  })

  it('returns null when Supabase reports no session', async () => {
    mocks.supabaseAuth.getUser.mockResolvedValue({
      data: { user: null },
    })

    expect(await getSessionUser()).toBeNull()
    expect(mocks.appUserFindUnique).not.toHaveBeenCalled()
  })

  it('returns null when the auth user has no app_user row', async () => {
    mocks.supabaseAuth.getUser.mockResolvedValue({
      data: { user: authUser() },
    })
    mocks.appUserFindUnique.mockResolvedValue(null)

    expect(await getSessionUser()).toBeNull()
  })

  it('returns null when the app_user row is deactivated', async () => {
    mocks.supabaseAuth.getUser.mockResolvedValue({
      data: { user: authUser() },
    })
    mocks.appUserFindUnique.mockResolvedValue(appUser({ active: false }))

    expect(await getSessionUser()).toBeNull()
  })

  it('returns the role-bound session user for an active account', async () => {
    mocks.supabaseAuth.getUser.mockResolvedValue({
      data: { user: authUser() },
    })
    mocks.appUserFindUnique.mockResolvedValue(appUser())

    const user = await getSessionUser()

    expect(user).toEqual({
      id: 10,
      authUserId: AUTH_USER_ID,
      email: 'estudiante@demo',
      role: UserRole.STUDENT,
    })
    expect(mocks.appUserFindUnique).toHaveBeenCalledWith({
      where: { authUserId: AUTH_USER_ID },
    })
  })
})
