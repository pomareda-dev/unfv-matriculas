import Link from 'next/link'
import { notFound } from 'next/navigation'

import type { ReactNode } from 'react'

import { formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import { getConfirmedEnrollmentForStudent } from '@/app/lib/ficha'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
} from '@/app/lib/matricula-queries'
import { getStudentForUser } from '@/app/lib/oferta'
import { getSessionUser } from '@/app/lib/session'

import { PrintButton } from './print-button'

/**
 * F7, T2 — Ficha imprimible de la matrícula confirmada (RF-11, S2).
 *
 * Se genera al vuelo (decisión 4 del doc 01) y solo para el estudiante
 * dueño con matrícula CONFIRMED (S5): cualquier otro caso responde 404, igual
 * que un código inexistente. La ficha es completa (S6) y se imprime sin el
 * chrome del área (S9). El rol ya está guardado en el layout del área.
 */

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Celda de dato con etiqueta: el par dt/dd que arma la ficha. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="text-sm text-gray-900">{children}</dd>
    </div>
  )
}

export default async function FichaPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  const params = await searchParams
  const codeParam = firstValue(params.matricula)
  const code = codeParam !== undefined && codeParam !== '' ? codeParam : undefined

  // Guard por capas: sesión → estudiante de la sesión → matrícula propia y
  // confirmada. Sin estudiante vinculado no hay ficha posible.
  const student = user !== null ? await getStudentForUser(BigInt(user.id)) : null
  const ficha =
    student !== null ? await getConfirmedEnrollmentForStudent(student.id, code) : null

  if (ficha === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/estudiante"
          className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
        >
          ← Volver al inicio
        </Link>
        <PrintButton />
      </div>

      <article className="print-card flex flex-col gap-6 rounded-xl border border-gray-200 bg-white p-6 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-col gap-1 border-b border-gray-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            UNFV · Matrículas
          </p>
          <h1 className="text-xl font-bold text-gray-900">Ficha de matrícula</h1>
          <p className="text-sm text-gray-700">
            Matrícula{' '}
            <span className="font-mono font-semibold text-gray-900">{ficha.code}</span>{' '}
            del ciclo{' '}
            <span className="font-semibold text-gray-900">{ficha.term.code}</span>
          </p>
          <p className="text-sm font-semibold text-gray-700">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                ENROLLMENT_STATUS_STYLES[ficha.status]
              }`}
            >
              {ENROLLMENT_STATUS_LABELS[ficha.status]}
            </span>
          </p>
        </header>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Datos del estudiante
          </h2>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
            <Field label="Apellidos y nombres">
              {ficha.student.lastName}, {ficha.student.firstName}
            </Field>
            <Field label="Código de estudiante">
              <span className="font-mono">{ficha.student.studentCode}</span>
            </Field>
            <Field label="Escuela profesional">
              {ficha.student.school.name} ({ficha.student.school.code})
            </Field>
          </dl>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Ciclo
          </h2>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
            <Field label="Ciclo">
              <span className="font-semibold">{ficha.term.code}</span>
            </Field>
            <Field label="Matrícula del ciclo">
              del {formatTermDate(ficha.term.enrollmentStart)} al{' '}
              {formatTermDate(ficha.term.enrollmentEnd)}
            </Field>
            <Field label="Importe de la matrícula">
              <span className="font-semibold">{formatTermFee(ficha.amount)}</span>
            </Field>
            <Field label="Secciones matriculadas">{ficha.items.length}</Field>
          </dl>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Secciones matriculadas
          </h2>
          {ficha.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
              La matrícula no tiene secciones registradas.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white print:rounded-none">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Curso</th>
                    <th className="px-4 py-2 font-semibold">Sección</th>
                    <th className="px-4 py-2 font-semibold">Docente</th>
                    <th className="px-4 py-2 font-semibold">Horarios</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ficha.items.map((item) => (
                    <tr key={item.id.toString()}>
                      <td className="px-4 py-3 text-gray-700">
                        <span className="font-medium text-gray-900">
                          {item.section.course.code}
                        </span>{' '}
                        — {item.section.course.name}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.section.code}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{item.section.teacher}</td>
                      <td className="px-4 py-3 text-gray-700">
                        {summarizeSchedule(item.section.scheduleSlots)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Pago confirmado
          </h2>
          {ficha.payment === null ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              La matrícula figura confirmada sin un pago validado registrado.
              Escribí a Tesorería para regularizar el comprobante.
            </p>
          ) : (
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-3 print:grid-cols-3">
              <Field label="Código de pago">
                <span className="font-mono">{ficha.payment.paymentCode}</span>
              </Field>
              <Field label="Referencia bancaria">
                <span className="font-mono">{ficha.payment.bankReference ?? '—'}</span>
              </Field>
              <Field label="Importe pagado">
                <span className="font-semibold">{formatTermFee(ficha.payment.amount)}</span>
              </Field>
            </dl>
          )}
        </section>

        <footer className="border-t border-gray-200 pt-4 text-xs text-gray-500">
          <p>
            Documento generado al vuelo desde la matrícula{' '}
            <span className="font-mono">{ficha.code}</span>: su validez se
            verifica en el sistema de matrículas de la UNFV.
          </p>
        </footer>
      </article>
    </div>
  )
}
