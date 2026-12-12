import { NextResponse, type NextRequest } from 'next/server'

import { resolveAccess } from '@/app/lib/access'
import { createSupabaseProxyClient } from '@/app/lib/supabase/proxy-client'

/**
 * Middleware de sesión (F1). Valida la sesión de Supabase Auth en cada request
 * y renueva los tokens vía @supabase/ssr. La aplicación de roles vive en los
 * layouts de servidor (requireRole), como dice el plan; aquí solo se mantiene a
 * los usuarios anónimos fuera de las rutas protegidas y se redirige a los
 * usuarios con sesión fuera de /login.
 */
export async function proxy(request: NextRequest) {
  const { client, getResponse } = createSupabaseProxyClient(request)

  // getUser() valida el token contra el servidor de auth en vez de confiar en
  // la presencia de la cookie (advertencia R3-002 de F0). La aplicación de roles
  // ocurre en los layouts de servidor (requireRole); el proxy solo mantiene a los
  // usuarios anónimos fuera de las rutas protegidas.
  const {
    data: { user },
  } = await client.auth.getUser()

  if (user === null) {
    const decision = resolveAccess(request.nextUrl.pathname, null)
    if (decision.kind === 'redirect') {
      return NextResponse.redirect(new URL(decision.to, request.url))
    }
  }

  return getResponse()
}

export const config = {
  // Todas las rutas excepto los internos de Next y los assets estáticos.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
