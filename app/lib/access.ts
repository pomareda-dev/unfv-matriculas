import { UserRole } from '@/app/generated/prisma/enums'

/**
 * Reglas puras de acceso por ruta y rol, compartidas por el proxy, los layouts
 * y los tests. Sin `server-only` aquí: proxy.ts tiene que poder importarlo.
 */

export const PUBLIC_PATHS = ['/', '/login'] as const

/**
 * Prefijos de API abiertos a llamadas anónimas. El webhook del banco (RN-09,
 * F6) lo invoca el banco demo sin sesión de la universidad: su única
 * autenticación es la firma HMAC que se verifica dentro del route handler.
 */
export const PUBLIC_API_PREFIXES = ['/api/webhook'] as const

/** A dónde llega cada rol después del login (entregable F1: cada rol alcanza su área). */
export const ROLE_HOME: Record<UserRole, string> = {
  [UserRole.STUDENT]: '/estudiante',
  [UserRole.REGISTRAR]: '/registros',
  [UserRole.ACADEMIC]: '/academico',
  [UserRole.TREASURY]: '/tesoreria',
  [UserRole.ADMIN]: '/admin',
}

/** Prefijo de ruta → rol dueño del área (guarda por ruta, S3). */
const AREA_BY_PREFIX: ReadonlyArray<readonly [string, UserRole]> = [
  ['/estudiante', UserRole.STUDENT],
  ['/registros', UserRole.REGISTRAR],
  ['/academico', UserRole.ACADEMIC],
  ['/tesoreria', UserRole.TREASURY],
  ['/admin', UserRole.ADMIN],
]

/** Rol dueño del área que contiene `pathname`, o null fuera de las áreas por rol. */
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
 * Decide el acceso a una ruta según el rol de quien llama (null = anónimo).
 * - `/` sigue siendo pública para todos (F4 agrega ahí la consulta pública de oferta).
 * - `/login` manda a un usuario autenticado a la home de su rol.
 * - Las rutas no públicas exigen sesión; los roles incorrectos se redirigen a
 *   su propia home en vez de mostrarles una página de error.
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
