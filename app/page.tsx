import Link from 'next/link'

import { signOut } from '@/app/actions/auth'
import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { TermOffer } from '@/app/components/term-offer'
import { ROLE_HOME } from '@/app/lib/access'
import {
  getOfferTerms,
  getTermOffer,
  resolveDefaultTerm,
} from '@/app/lib/oferta'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

/**
 * Landing pública (F4, RF-05): la oferta del ciclo vigente (el último
 * abierto; si no, el más reciente con secciones) agrupada por escuela con
 * horarios y vacantes libres, visible sin sesión. El acceso al login es
 * discreto (decisión del usuario: «solo consulta pública»).
 */
export default async function Home() {
  const [user, terms] = await Promise.all([getSessionUser(), getOfferTerms()])
  const term = resolveDefaultTerm(terms)
  const sections = term !== null ? await getTermOffer(term.id, null) : []

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-t-8 border-primary bg-card">
        <div className="border-b border-border">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4">
            <Link
              href="/"
              className="type-label text-foreground hover:text-primary-hover"
            >
              UNFV · Sistema de Matrículas
            </Link>
            {user !== null ? (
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
            ) : (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Entrar
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <h1 className="type-display-4">Oferta académica</h1>
        {term !== null ? (
          <p className="mt-2 type-caption text-muted-foreground">
            Ciclo {term.code} · {TERM_STATUS_LABELS[term.status]} · matrícula
            del {formatTermDate(term.enrollmentStart)} al{' '}
            {formatTermDate(term.enrollmentEnd)} · importe{' '}
            {formatTermFee(term.enrollmentFee)}
          </p>
        ) : (
          <p className="mt-2 type-caption text-muted-foreground">Ciclo actual</p>
        )}

        <div className="mt-8">
          {term === null ? (
            <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center type-body text-muted-foreground">
              Todavía no hay oferta académica publicada. Vuelve a consultar
              cuando el área académica registre secciones de un ciclo.
            </p>
          ) : (
            <TermOffer sections={sections} />
          )}
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-4">
          <p className="type-caption text-muted-foreground">
            Demo académica del curso Análisis y Diseño de Sistemas OO ·
            Universidad Nacional Federico Villarreal · Datos ficticios
          </p>
        </div>
      </footer>
    </div>
  )
}
