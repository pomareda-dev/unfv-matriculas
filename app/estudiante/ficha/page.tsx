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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { PrintButton } from './print-button'

/**
 * F7, T2 — Ficha imprimible de la matrícula confirmada (RF-11, S2).
 *
 * Se genera al vuelo (decisión 4 del doc 01) y solo para el estudiante
 * dueño con matrícula CONFIRMED (S5): cualquier otro caso responde 404, igual
 * que un código inexistente. La ficha es completa (S6) y se imprime sin el
 * chrome del área (S9). El rol ya está guardado en el layout del área.
 *
 * Contrato de impresión (docs/DESIGN.md no aplica en papel): el artículo
 * lleva `print-card` (fondo blanco y sin cortes internos, ver
 * app/globals.css), las filas de la tabla no se parten y los textos de
 * apoyo se imprimen en negro. La navegación y los botones quedan ocultos
 * con `print:hidden` acá y en `AreaShell`.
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
      <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground print:text-foreground">
        {label}
      </dt>
      <dd className="type-body text-foreground">{children}</dd>
    </div>
  )
}

/** Título de sección de la ficha. */
function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="type-caption font-semibold uppercase tracking-wide text-muted-foreground print:text-foreground">
      {children}
    </h2>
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
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/estudiante" />}
        >
          ← Volver al inicio
        </Button>
        <PrintButton />
      </div>

      <article className="print-card flex flex-col gap-6 rounded-xl border border-border bg-card p-6 print:rounded-none print:border-0 print:bg-white print:p-0">
        <header className="flex flex-col gap-2 border-b border-border pb-4">
          <p className="type-caption font-semibold uppercase tracking-wide text-muted-foreground print:text-foreground">
            UNFV · Matrículas
          </p>
          <h1 className="type-display-2">Ficha de matrícula</h1>
          <p className="type-caption text-foreground">
            Matrícula{' '}
            <span className="font-mono font-semibold">{ficha.code}</span> del
            ciclo <span className="font-semibold">{ficha.term.code}</span>
          </p>
          <p>
            <Badge
              variant="outline"
              className={`${ENROLLMENT_STATUS_STYLES[ficha.status]} print:border-0 print:bg-transparent print:p-0 print:text-foreground`}
            >
              {ENROLLMENT_STATUS_LABELS[ficha.status]}
            </Badge>
          </p>
        </header>

        <section className="flex flex-col gap-3">
          <SectionTitle>Datos del estudiante</SectionTitle>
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
          <SectionTitle>Ciclo</SectionTitle>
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
          <SectionTitle>Secciones matriculadas</SectionTitle>
          {ficha.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center type-caption text-muted-foreground print:bg-transparent print:text-foreground">
              La matrícula no tiene secciones registradas.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card print:rounded-none print:bg-transparent">
              <table className="w-full text-sm">
                <thead className="border-b border-border text-left">
                  <tr>
                    <th className="px-4 py-2 font-semibold text-foreground">
                      Curso
                    </th>
                    <th className="px-4 py-2 font-semibold text-foreground">
                      Sección
                    </th>
                    <th className="px-4 py-2 font-semibold text-foreground">
                      Docente
                    </th>
                    <th className="px-4 py-2 font-semibold text-foreground">
                      Horarios
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ficha.items.map((item) => (
                    <tr key={item.id.toString()} className="border-b border-border">
                      <td className="px-4 py-3 text-foreground">
                        <span className="font-medium">
                          {item.section.course.code}
                        </span>{' '}
                        — {item.section.course.name}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {item.section.code}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {item.section.teacher}
                      </td>
                      <td className="px-4 py-3 text-foreground">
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
          <SectionTitle>Pago confirmado</SectionTitle>
          {ficha.payment === null ? (
            <p className="rounded-xl border border-border bg-muted px-4 py-3 type-caption text-foreground print:bg-transparent">
              La matrícula figura confirmada sin un pago validado registrado.
              Escribe a Tesorería para regularizar el comprobante.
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

        <footer className="border-t border-border pt-4 type-caption text-muted-foreground print:text-foreground">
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
