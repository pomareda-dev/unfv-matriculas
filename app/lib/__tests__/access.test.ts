import { describe, expect, it } from 'vitest'

import { UserRole } from '@/app/generated/prisma/enums'

import {
  ROLE_HOME,
  areaRoleForPath,
  resolveAccess,
} from '../access'

const ALLOW = { kind: 'allow' } as const

describe('ROLE_HOME', () => {
  it('gives every role a distinct home area', () => {
    const homes = Object.values(ROLE_HOME)
    expect(new Set(homes).size).toBe(homes.length)
    for (const role of Object.values(UserRole)) {
      expect(ROLE_HOME[role]).toMatch(/^\//)
    }
  })
})

describe('areaRoleForPath', () => {
  it('maps each area prefix to its owning role', () => {
    expect(areaRoleForPath('/estudiante')).toBe(UserRole.STUDENT)
    expect(areaRoleForPath('/registros')).toBe(UserRole.REGISTRAR)
    expect(areaRoleForPath('/academico')).toBe(UserRole.ACADEMIC)
    expect(areaRoleForPath('/tesoreria')).toBe(UserRole.TREASURY)
    expect(areaRoleForPath('/admin')).toBe(UserRole.ADMIN)
  })

  it('covers nested paths but not look-alike prefixes', () => {
    expect(areaRoleForPath('/academico/cursos')).toBe(UserRole.ACADEMIC)
    expect(areaRoleForPath('/admin/usuarios/3')).toBe(UserRole.ADMIN)
    // '/administracion' does not belong to the /admin area.
    expect(areaRoleForPath('/administracion')).toBeNull()
  })

  it('returns null outside role areas', () => {
    expect(areaRoleForPath('/')).toBeNull()
    expect(areaRoleForPath('/login')).toBeNull()
    expect(areaRoleForPath('/otro')).toBeNull()
  })
})

describe('resolveAccess', () => {
  it('keeps the landing open to everyone, including signed-in roles', () => {
    expect(resolveAccess('/', null)).toEqual(ALLOW)
    for (const role of Object.values(UserRole)) {
      expect(resolveAccess('/', role)).toEqual(ALLOW)
    }
  })

  it('sends anonymous users to /login on protected paths', () => {
    expect(resolveAccess('/estudiante', null)).toEqual({
      kind: 'redirect',
      to: '/login',
    })
    expect(resolveAccess('/admin/usuarios', null)).toEqual({
      kind: 'redirect',
      to: '/login',
    })
  })

  it('keeps the bank webhook open to anonymous callers (RN-09, F6)', () => {
    // El banco notifica los pagos sin sesión de la universidad: la única
    // autenticación del webhook es la firma HMAC del payload (S10).
    expect(resolveAccess('/api/webhook/banco', null)).toEqual(ALLOW)
    for (const role of Object.values(UserRole)) {
      expect(resolveAccess('/api/webhook/banco', role)).toEqual(ALLOW)
    }
  })

  it('still protects other API paths for anonymous callers', () => {
    expect(resolveAccess('/api/otro', null)).toEqual({
      kind: 'redirect',
      to: '/login',
    })
  })

  it('redirects signed-in users away from /login to their area', () => {
    expect(resolveAccess('/login', UserRole.TREASURY)).toEqual({
      kind: 'redirect',
      to: ROLE_HOME[UserRole.TREASURY],
    })
  })

  it('allows each role inside its own area (nested included)', () => {
    expect(resolveAccess('/estudiante', UserRole.STUDENT)).toEqual(ALLOW)
    expect(resolveAccess('/estudiante/matricula', UserRole.STUDENT)).toEqual(
      ALLOW,
    )
    expect(resolveAccess('/admin/usuarios', UserRole.ADMIN)).toEqual(ALLOW)
  })

  it('redirects wrong roles to their own home instead of allowing', () => {
    expect(resolveAccess('/tesoreria', UserRole.STUDENT)).toEqual({
      kind: 'redirect',
      to: ROLE_HOME[UserRole.STUDENT],
    })
    expect(resolveAccess('/estudiante', UserRole.ACADEMIC)).toEqual({
      kind: 'redirect',
      to: ROLE_HOME[UserRole.ACADEMIC],
    })
  })

  it('lets any authenticated role reach non-area protected routes', () => {
    expect(resolveAccess('/perfil', UserRole.REGISTRAR)).toEqual(ALLOW)
  })
})
