import Link from 'next/link'

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { EnrollmentDetail, SelectedSectionsSummary, type ActivePaymentView } from '@/app/components/enrollment-views'
import { readSelectedSectionIds } from '@/app/lib/matricula'
import { getEnrollmentForStudentTerm, getSelectedSections } from '@/app/lib/matricula-queries'
import { ensureActivePayment } from '@/app/lib/pagos'
import {
  getOfferTerms,
  getStudentForUser,
  resolveDefaultTerm,
} from '@/app/lib/oferta'
import { getSessionUser } from '@/app/lib/session'

import { ConfirmEnrollmentForm } from './confirm-form'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

type TermRow = Awaited<ReturnType<typeof getOfferTerms>>[number]

export default async function MatriculaPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  const params = await searchParams
  const success = firstValue(params.exito) === '1'
  const termParam = firstValue(params.ciclo)

  const student = user !== null ? await getStudentForUser(BigInt(user.id)) : null

  // Ciclo: el pedido explícito o, por defecto, el activo (misma regla que
  // la oferta, S3 de F4).
  const terms = await getOfferTerms()
  const selectedTerm =
    (termParam !== undefined
      ? terms.find((t) => t.id.toString() === termParam)
      : undefined) ?? resolveDefaultTerm(terms)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Tu matrícula</h1>
        <Link
          href="/estudiante/oferta"
          className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
        >
          ← Volver a la oferta
        </Link>
      </div>

      {student === null && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No encontramos tu registro de estudiante vinculado a esta cuenta, así
          que no podemos matricularte. Escribí a Registraduría para regularizar
          tu registro.
        </p>
      )}

      {selectedTerm === null && (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
          Todavía no hay un ciclo con oferta académica. Volvé a consultar cuando
          Académico publique secciones.
        </p>
      )}

      {success && student !== null && selectedTerm !== null && (
        <p className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          Tu matrícula quedó registrada y está pendiente de pago.
        </p>
      )}

      {student !== null && selectedTerm !== null && (
        <ExistingOrSummary
          studentId={student.id}
          term={selectedTerm}
          params={params}
        />
      )}
    </div>
  )
}

/**
 * Tres estados (RF-06 + decisión L4): matrícula existente → detalle y
 * bloqueo; selección nueva → resumen + confirmación; sin selección →
 * estado vacío que invita a elegir secciones en la oferta.
 */
async function ExistingOrSummary({
  studentId,
  term,
  params,
}: {
  studentId: bigint
  term: TermRow
  params: Record<string, string | string[] | undefined>
}) {
  const existing = await getEnrollmentForStudentTerm(studentId, term.id)

  if (existing !== null) {
    // F6 (S1): la matrícula pendiente muestra su código de pago activo.
    let payment: ActivePaymentView | undefined
    if (existing.status === 'PENDING_PAYMENT') {
      const active = await ensureActivePayment(existing.id)
      if (active.ok) {
        payment = { code: active.payment.paymentCode, amount: active.payment.amount }
      }
    }
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          Ya tenés una matrícula registrada en este ciclo, así que una nueva
          quedó bloqueada. Si algo está mal, escribí a Registraduría.
        </p>
        <EnrollmentDetail enrollment={existing} payment={payment} />
      </div>
    )
  }

  const selectedIds = readSelectedSectionIds(params.secciones)

  if (selectedIds.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
        Todavía no elegiste secciones para matricularte. Andá a la{' '}
        <Link href="/estudiante/oferta" className="font-medium text-blue-600 hover:text-blue-700">
          oferta académica
        </Link>
        , marcá las secciones que querés tomar y confirmá tu matrícula.
      </p>
    )
  }

  const sectionIds = selectedIds.map((id) => BigInt(id))
  const sections = await getSelectedSections(term.id, sectionIds)
  const dropped = sections.length < new Set(selectedIds).size

  if (sections.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
        Las secciones que marcaste ya no están disponibles en este ciclo. Andá a{' '}
        la{' '}
        <Link href="/estudiante/oferta" className="font-medium text-blue-600 hover:text-blue-700">
          oferta académica
        </Link>{' '}
        y volvé a armar tu selección.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {dropped && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Algunas secciones marcadas no pertenecen a este ciclo y fueron
          descartadas del resumen.
        </p>
      )}

      <SelectedSectionsSummary sections={sections} />

      <p className="text-sm text-gray-600">
        Importe de la matrícula del ciclo{' '}
        <span className="font-semibold text-gray-900">{term.code}</span> (
        {TERM_STATUS_LABELS[term.status]}, del {formatTermDate(term.enrollmentStart)} al{' '}
        {formatTermDate(term.enrollmentEnd)}):{' '}
        <span className="font-semibold text-gray-900">
          {formatTermFee(term.enrollmentFee)}
        </span>
        . El monto se fija al registrar la matrícula.
      </p>

      <ConfirmEnrollmentForm
        termId={term.id.toString()}
        sectionIds={sections.map((section) => section.id.toString())}
      />
    </div>
  )
}
