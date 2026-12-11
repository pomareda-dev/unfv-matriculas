import Link from 'next/link'

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import { EnrollmentStatus } from '@/app/generated/prisma/enums'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
  getEnrollmentForStudentTerm,
  getSelectedSections,
} from '@/app/lib/matricula-queries'
import { readSelectedSectionIds } from '@/app/lib/matricula'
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

/** Detalle de la matrícula existente (bloquea una segunda, S6/decisión L4). */
function EnrollmentDetail({
  enrollment,
}: {
  enrollment: NonNullable<Awaited<ReturnType<typeof getEnrollmentForStudentTerm>>>
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            ENROLLMENT_STATUS_STYLES[enrollment.status]
          }`}
        >
          {ENROLLMENT_STATUS_LABELS[enrollment.status]}
        </span>
        <p className="text-sm text-gray-700">
          Matrícula <span className="font-semibold text-gray-900">{enrollment.code}</span> del
          ciclo <span className="font-semibold text-gray-900">{enrollment.term.code}</span> ·
          importe{' '}
          <span className="font-semibold text-gray-900">
            {formatTermFee(enrollment.amount)}
          </span>
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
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
            {enrollment.items.map((item) => (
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

      {enrollment.status === EnrollmentStatus.PENDING_PAYMENT && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Tu matrícula está pendiente de pago: la vacante de cada sección queda
          reservada a tu nombre. El código de pago y la confirmación vía banco
          demo llegan con la fase de pagos.
        </p>
      )}
    </div>
  )
}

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

type TermRow = Awaited<ReturnType<typeof getOfferTerms>>[number]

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
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          Ya tenés una matrícula registrada en este ciclo, así que una nueva
          quedó bloqueada. Si algo está mal, escribí a Registraduría.
        </p>
        <EnrollmentDetail enrollment={existing} />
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

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-2 font-semibold">Curso</th>
              <th className="px-4 py-2 font-semibold">Sección</th>
              <th className="px-4 py-2 font-semibold">Docente</th>
              <th className="px-4 py-2 font-semibold">Créditos</th>
              <th className="px-4 py-2 font-semibold">Horarios</th>
              <th className="px-4 py-2 font-semibold">Escuela</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sections.map((section) => (
              <tr key={section.id.toString()}>
                <td className="px-4 py-3 text-gray-700">
                  <span className="font-medium text-gray-900">{section.course.code}</span>{' '}
                  — {section.course.name}
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{section.code}</td>
                <td className="px-4 py-3 text-gray-700">{section.teacher}</td>
                <td className="px-4 py-3 text-gray-700">{section.course.credits}</td>
                <td className="px-4 py-3 text-gray-700">
                  {summarizeSchedule(section.scheduleSlots)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {section.course.curriculum.school.name}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
