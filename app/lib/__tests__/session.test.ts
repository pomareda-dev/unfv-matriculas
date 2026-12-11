import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookieState = vi.hoisted(() => ({ values: new Map<string, string>() }))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieState.values.get(name)
      return value === undefined ? undefined : { name, value }
    },
  }),
}))

import { UserRole } from '@/app/generated/prisma/enums'
import { DEMO_ROLE_COOKIE, getSessionUser } from '../session'

describe('getSessionUser (F0 demo stub)', () => {
  beforeEach(() => {
    cookieState.values.clear()
  })

  it('returns null when no demo role cookie is set', async () => {
    expect(await getSessionUser()).toBeNull()
  })

  it('returns null for an unknown role value', async () => {
    cookieState.values.set(DEMO_ROLE_COOKIE, 'SUPERUSER')
    expect(await getSessionUser()).toBeNull()
  })

  it('returns the demo user for every role', async () => {
    for (const role of Object.values(UserRole)) {
      cookieState.values.set(DEMO_ROLE_COOKIE, role)

      const user = await getSessionUser()

      expect(user?.role).toBe(role)
      expect(user?.email).toMatch(/@demo/)
      expect(user?.name).toBeTruthy()
      expect(user?.id).toBeGreaterThan(0)
    }
  })
})
