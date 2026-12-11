import Link from 'next/link'
import { redirect } from 'next/navigation'

import { signOut } from '@/app/actions/auth'
import { ROLE_HOME } from '@/app/lib/access'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { BancoDemoForm } from './banco-demo-form'

/**
 * F6, T4 — Banco demo (RF-09, S2/S11): simula la entidad bancaria del
 * documento. Requiere sesión (cualquier rol); sin sesión manda a /login,
 * como el resto de las áreas.
 *
 * R1-002 (revisión nativa): el banco NO consulta los datos del pago ni
 * muestra información del estudiante (los códigos son predecibles y
 * cualquier rol logueado puede pasar por acá). Como un banco real, solo
 * recibe el código y el monto que el estudiante le dicta; si algo no
 * coincide, responde el webhook de la universidad.
 *
 * La página arma su propio chrome público (banda naranja, wordmark UNFV,
 * ancho de lectura y nota de demo), sin el shell de las áreas por rol.
 */

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function BancoDemoPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  if (user === null) redirect('/login')

  const params = await searchParams
  const codeParam = firstValue(params.codigo)?.trim() ?? ''

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-t-8 border-primary bg-card">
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
              <span className="type-label text-foreground">Banco demo</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden type-caption text-muted-foreground md:inline">
                {user.email}
              </span>
              <Badge variant="outline" className="font-medium">
                {ROLE_LABELS[user.role]}
              </Badge>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href={ROLE_HOME[user.role]} />}
              >
                Ir a mi área
              </Button>
              <form action={signOut}>
                <Button type="submit" variant="outline" size="sm">
                  Salir
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <h1 className="type-display-3">Pago de matrícula UNFV</h1>
        <p className="mt-2 type-caption text-muted-foreground">
          Banco demo · ventanilla simulada del webhook de pagos (RN-09/RN-10)
        </p>

        <section
          aria-labelledby="ventanilla-banco"
          className="mt-8 max-w-xl rounded-xl border border-border bg-card p-6"
        >
          <h2 id="ventanilla-banco" className="type-display-1">
            Ventanilla de pago
          </h2>
          <p className="mt-2 mb-6 type-body text-muted-foreground">
            Simulación de la ventanilla bancaria: como en un banco real, la
            ventanilla no conoce tu matrícula. Ingresa el código de pago y el
            monto tal como figuran en tu vista de matrícula. La operación viaja
            firmada al webhook de la universidad (RN-09), que confirma la
            matrícula si el importe coincide (RN-10).
          </p>

          <BancoDemoForm defaultCode={codeParam === '' ? undefined : codeParam} />
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-4">
          <p className="type-caption text-muted-foreground">
            Banco demo de la asignatura Análisis y Diseño de Sistemas OO ·
            Universidad Nacional Federico Villarreal · Datos ficticios, sin
            dinero real
          </p>
        </div>
      </footer>
    </div>
  )
}
