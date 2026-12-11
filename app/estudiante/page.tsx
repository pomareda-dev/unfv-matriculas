import Link from 'next/link'

import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import {
  buildEnrollmentTimeline,
  type TimelineEvent,
} from '@/app/lib/estado'
import {
  getStudentEnrollmentsWithPayments,
  pickFeaturedEnrollment,
} from '@/app/lib/estado-queries'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
} from '@/app/lib/matricula-queries'
import { getStudentForUser } from '@/app/lib/oferta'
import { getSessionUser } from '@/app/lib/session'

export const dynamic = 'force-dynamic'

/** Código de un intento de pago activo (el único `PENDING` de la matrícula). */
function findPendingPayment(payments: { paymentCode: string; status: PaymentStatus }[]) {
  return payments.find((payment) => payment.status === PaymentStatus.PENDING)
}

/** Color del marcador del timeline: registro, pago, o estado actual. */
function dotClass(event: TimelineEvent, status: EnrollmentStatus): string {
  if (event.kind === 'ENROLLMENT') return 'bg-gray-400'
  if (event.kind === 'PAYMENT') {
    if (event.paymentStatus === PaymentStatus.VALIDATED) return 'bg-green-500'
    if (event.paymentStatus === PaymentStatus.REJECTED) return 'bg-red-500'
    return 'bg-amber-500'
  }
  if (status === EnrollmentStatus.CONFIRMED) return 'bg-green-500'
  if (status === EnrollmentStatus.IN_PAYMENT_VALIDATION) return 'bg-blue-500'
  if (status === EnrollmentStatus.REJECTED) return 'bg-red-500'
  return 'bg-amber-500'
}

function fichaHref(code: string): string {
  return `/estudiante/ficha?matricula=${encodeURIComponent(code)}`
}

export default async function EstudiantePage() {
  const user = await getSessionUser()
  const student = user !== null ? await getStudentForUser(BigInt(user.id)) : null
  const enrollments =
    student !== null ? await getStudentEnrollmentsWithPayments(student.id) : []

  // S1: la matrícula del ciclo por defecto; el resto, como lista compacta.
  const featured = pickFeaturedEnrollment(enrollments)
  const others = enrollments.filter((enrollment) => enrollment.id !== featured?.id)
  const pendingPayment = featured !== null ? findPendingPayment(featured.payments) : undefined
  const timeline =
    featured !== null
      ? buildEnrollmentTimeline({
          code: featured.code,
          status: featured.status,
          termCode: featured.term.code,
          payments: featured.payments,
        })
      : []

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold text-gray-900">Inicio</h1>

      {student === null && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No encontramos tu registro de estudiante vinculado a esta cuenta, así
          que no podemos mostrarte tus matrículas. Escribí a Registraduría para
          regularizar tu registro.
        </p>
      )}

      {student !== null && featured === null && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
          <p>Todavía no tenés ninguna matrícula registrada.</p>
          <p className="mt-2">
            Elegí tus secciones en la{' '}
            <Link
              href="/estudiante/oferta"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              oferta académica
            </Link>{' '}
            y confirmá tu matrícula en{' '}
            <Link
              href="/estudiante/matricula"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Tu matrícula
            </Link>
            .
          </p>
        </div>
      )}

      {featured !== null && (
        <section className="flex flex-col gap-5 rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-gray-900">
              Ciclo {featured.term.code}
            </h2>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                ENROLLMENT_STATUS_STYLES[featured.status]
              }`}
            >
              {ENROLLMENT_STATUS_LABELS[featured.status]}
            </span>
            <span className="text-sm text-gray-500">
              Importe {formatTermFee(featured.amount)}
            </span>
          </div>

          <p className="text-sm text-gray-600">
            Matrícula{' '}
            <span className="font-semibold text-gray-900">{featured.code}</span>
            {featured.items.length > 0 && (
              <>
                {' '}
                · secciones:{' '}
                <span className="font-medium text-gray-900">
                  {featured.items
                    .map((item) => item.section.course.code)
                    .join(', ')}
                </span>
              </>
            )}
          </p>

          {featured.status === EnrollmentStatus.CONFIRMED && (
            <Link
              href={fichaHref(featured.code)}
              className="self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Ver ficha imprimible →
            </Link>
          )}

          {featured.status === EnrollmentStatus.PENDING_PAYMENT && pendingPayment !== undefined && (
            <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <p>
                La matrícula está pendiente de pago: la vacante de cada sección
                queda reservada a tu nombre.
              </p>
              <p>
                Código de pago{' '}
                <span className="font-semibold text-gray-900">
                  {pendingPayment.paymentCode}
                </span>
              </p>
              <p>
                <Link
                  href={`/banco-demo?codigo=${encodeURIComponent(pendingPayment.paymentCode)}`}
                  className="font-semibold text-amber-900 underline decoration-amber-400 underline-offset-2 hover:text-amber-700"
                >
                  Pagar en el banco demo →
                </Link>
              </p>
            </div>
          )}

          {featured.status === EnrollmentStatus.PENDING_PAYMENT && pendingPayment === undefined && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              La matrícula está pendiente de pago y todavía no tiene un código
              emitido.{' '}
              <Link
                href="/estudiante/matricula"
                className="font-semibold text-amber-900 underline decoration-amber-400 underline-offset-2 hover:text-amber-700"
              >
                Consultá tu matrícula
              </Link>{' '}
              para generar el código de pago.
            </p>
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                Historial de la matrícula
              </h3>
              <p className="text-xs text-gray-400">
                Sin fechas: se muestra en orden lógico (registro, intentos de
                pago y estado actual).
              </p>
            </div>
            <ol className="flex flex-col">
              {timeline.map((event, index) => (
                <li key={event.key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotClass(
                        event,
                        featured.status,
                      )}`}
                    />
                    {index < timeline.length - 1 && (
                      <span className="w-px flex-1 bg-gray-200" />
                    )}
                  </div>
                  <div
                    className={`flex flex-col gap-0.5 ${
                      index < timeline.length - 1 ? 'pb-4' : ''
                    }`}
                  >
                    <p className="text-sm font-semibold text-gray-900">
                      {event.title}
                    </p>
                    <p className="text-sm text-gray-600">{event.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-gray-900">Otros ciclos</h2>
          <ul className="flex flex-col gap-2">
            {others.map((enrollment) => (
              <li
                key={enrollment.id.toString()}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-gray-200 bg-white px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900">
                    Ciclo {enrollment.term.code}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      ENROLLMENT_STATUS_STYLES[enrollment.status]
                    }`}
                  >
                    {ENROLLMENT_STATUS_LABELS[enrollment.status]}
                  </span>
                  <span className="text-sm text-gray-500">
                    {enrollment.code} · {formatTermFee(enrollment.amount)}
                  </span>
                </div>
                {enrollment.status === EnrollmentStatus.CONFIRMED && (
                  <Link
                    href={fichaHref(enrollment.code)}
                    className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
                  >
                    Ficha imprimible
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link
        href="/estudiante/oferta"
        className="rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-300 hover:bg-blue-50"
      >
        <p className="text-sm font-semibold text-blue-600">F4 · Oferta académica</p>
        <p className="mt-1 text-lg font-bold text-gray-900">
          Elegí tus secciones y matriculate
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Marcá las secciones que querés tomar y confirmá tu matrícula: el
          sistema valida periodo, prerrequisitos, vacantes y horarios en una
          sola transacción.
        </p>
      </Link>
      <Link
        href="/estudiante/matricula"
        className="rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-300 hover:bg-blue-50"
      >
        <p className="text-sm font-semibold text-blue-600">F5 · Tu matrícula</p>
        <p className="mt-1 text-lg font-bold text-gray-900">
          Consultá tu matrícula del ciclo
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Estado e ítems de tu matrícula del ciclo activo, con el importe fijado
          al registrarse.
        </p>
      </Link>
    </div>
  )
}
