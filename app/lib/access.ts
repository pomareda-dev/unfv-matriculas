import { UserRole } from '@/app/generated/prisma/enums'

/**
 * Pure route/role access rules shared by the proxy, layouts and tests.
 * No `server-only` here: proxy.ts must be able to import it.
 */

export const PUBLIC_PATHS = ['/', '/login'] as const

/**
 * API prefixes open to anonymous callers. The bank webhook (RN-09, F6) is
 * called by the demo bank with no university session: its only
 * authentication is the HMAC signature verified inside the route.
 */
export const PUBLIC_API_PREFIXES = ['/api/webhook'] as const

/** Where each role lands after login (F1 deliverable: each role reaches its area). */
export const ROLE_HOME: Record<UserRole, string> = {
  [UserRole.STUDENT]: '/estudiante',
  [UserRole.REGISTRAR]: '/registros',
  [UserRole.ACADEMIC]: '/academico',
  [UserRole.TREASURY]: '/tesoreria',
  [UserRole.ADMIN]: '/admin',
}

/** Route prefix → role that owns the area (guards by route, S3). */
const AREA_BY_PREFIX: ReadonlyArray<readonly [string, UserRole]> = [
  ['/estudiante', UserRole.STUDENT],
  ['/registros', UserRole.REGISTRAR],
  ['/academico', UserRole.ACADEMIC],
  ['/tesoreria', UserRole.TREASURY],
  ['/admin', UserRole.ADMIN],
]

/** Role that owns the area containing `pathname`, or null outside role areas. */
export function areaRoleForPath(pathname: string): UserRole | null {
  for (const [prefix, role] of AREA_BY_PREFIX) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return role
    }
  }
  return null
}

export type AccessDecision =
  | { kind: 'allow' }
  | { kind: 'redirect'; to: string }

/**
 * Decide access for a path given the caller's role (null = anonymous).
 * - `/` stays public for everyone (F4 adds a public offer view there).
 * - `/login` sends an authenticated user to their role home.
 * - Non-public paths require a session; wrong roles are redirected to
 *   their own home instead of being shown an error page.
 */
export function resolveAccess(
  pathname: string,
  role: UserRole | null,
): AccessDecision {
  if (pathname === '/login') {
    return role === null
      ? { kind: 'allow' }
      : { kind: 'redirect', to: ROLE_HOME[role] }
  }

  if ((PUBLIC_PATHS as readonly string[]).includes(pathname)) {
    return { kind: 'allow' }
  }

  if (
    PUBLIC_API_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return { kind: 'allow' }
  }

  if (role === null) {
    return { kind: 'redirect', to: '/login' }
  }

  const area = areaRoleForPath(pathname)
  if (area === null || area === role) {
    return { kind: 'allow' }
  }

  return { kind: 'redirect', to: ROLE_HOME[role] }
}
