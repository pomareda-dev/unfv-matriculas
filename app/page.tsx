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

export const dynamic = 'force-dynamic'

/**
 * Public landing (F4, RF-05): the login/my-area hero plus the offer of the
 * active term (latest OPEN, fallback to the most recent one with sections)
 * grouped by school with schedules and free slots — visible without session.
 */
export default async function Home() {
  const [user, terms] = await Promise.all([getSessionUser(), getOfferTerms()])
  const term = resolveDefaultTerm(terms)
  const sections = term !== null ? await getTermOffer(term.id, null) : []

  return (
    <main className="flex min-h-screen flex-col items-center gap-10 bg-gray-50 p-8">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">UNFV · Matrículas</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Sistema de Matrículas
        </h1>

        {user !== null ? (
          <div className="mt-6">
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Correo:</dt>
                <dd className="text-gray-900">{user.email}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Rol:</dt>
                <dd className="text-gray-900">{ROLE_LABELS[user.role]}</dd>
              </div>
            </dl>
            <div className="mt-6 flex items-center gap-3">
              <Link
                href={ROLE_HOME[user.role]}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Ir a mi área
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-gray-500">
              Demo académica del curso Análisis y Diseño de Sistemas OO.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Entrar
            </Link>
          </div>
        )}
      </div>

      <section className="flex w-full max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-gray-900">
            Oferta académica del ciclo{' '}
            {term !== null ? term.code : 'actual'}
          </h2>
          {term !== null && (
            <p className="text-sm text-gray-500">
              {TERM_STATUS_LABELS[term.status]} · matrícula del{' '}
              {formatTermDate(term.enrollmentStart)} al{' '}
              {formatTermDate(term.enrollmentEnd)} · importe{' '}
              {formatTermFee(term.enrollmentFee)}
            </p>
          )}
        </div>

        {term === null ? (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
            Todavía no hay oferta académica publicada. Volve a consultar
            cuando Académico registre secciones de un ciclo.
          </p>
        ) : (
          <TermOffer sections={sections} />
        )}
      </section>
    </main>
  )
}
