import Link from 'next/link'

import { SignOut } from '@phosphor-icons/react/dist/ssr'
import type { ReactNode } from 'react'

import { signOut } from '@/app/actions/auth'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import type { SessionUser } from '@/app/lib/session'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/**
 * Chrome compartido (server-side) de las áreas por rol. Cada layout de área
 * guarda el acceso con requireRole() antes de renderizar este shell
 * (S3: las guardas viven en los layouts de servidor).
 *
 * Contrato de impresión: el header lleva `print:hidden` y el `main` anula
 * paddings en impresión, para que la ficha imprimible (/estudiante/ficha)
 * salga limpia en papel (docs/DESIGN.md no aplica en impresión).
 */
export function AreaShell({
  user,
  title,
  children,
}: {
  user: SessionUser
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background print:min-h-0 print:bg-white">
      <header className="border-t-8 border-primary bg-card print:hidden">
        <div className="border-b border-border">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="type-label text-foreground hover:text-primary-hover"
              >
                UNFV · Sistema de Matrículas
              </Link>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <span className="type-label text-foreground">{title}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="hidden type-caption text-muted-foreground md:inline">
                {user.email}
              </span>
              <Badge variant="outline" className="font-medium">
                {ROLE_LABELS[user.role]}
              </Badge>
              <form action={signOut}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <SignOut data-icon="inline-start" />
                  Salir
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 print:max-w-none print:px-0 print:py-0">
        {children}
      </main>
    </div>
  )
}

/** Tarjeta de sección aún no implementada, con estilo del design system. */
export function UpcomingCard({ phase, features }: { phase: string; features: string[] }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-6">
      <p className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
        {phase}
      </p>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-foreground">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <span aria-hidden="true" className="text-border">○</span>
            {feature}
          </li>
        ))}
      </ul>
    </div>
  )
}
