import Link from 'next/link'

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { EnrollmentDetail, SelectedSectionsSummary, type ActivePaymentView } from '@/app/components/enrollment-views'
import { TermOffer } from '@/app/components/term-offer'
import { StudentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import {
  getEnrollmentForStudentTerm,
  getSelectedSections,
  getStudentByCode,
} from '@/app/lib/matricula-queries'
import { readSelectedSectionIds } from '@/app/lib/matricula'
import { ensureActivePayment } from '@/app/lib/pagos'
import { getOfferTerms, getTermOffer, resolveDefaultTerm } from '@/app/lib/oferta'

import { ConfirmPresencialForm } from './confirm-form'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Positive integer id from a query param; null when absent or garbage. */
function parseId(value: string | undefined): bigint | null {
  if (value === undefined || !/^\d+$/.test(value)) return null
  return BigInt(value)
}

const SEARCH_FORM = (
  <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4">
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-gray-700">Código de estudiante</span>
      <input
        type="text"
        name="codigo"
        required
        inputMode="numeric"
        pattern="\d{6,12}"
        maxLength={12}
        placeholder="20230045"
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
    </label>
    <button
      type="submit"
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
    >
      Buscar
    </button>
  </form>
)

export default async function MatriculaPresencialPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const codeParam = firstValue(params.codigo)?.trim()
  const success = firstValue(params.exito) === '1'

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold text-gray-900">Matrícula presencial</h1>
      <p className="text-sm text-gray-600">
        Registrá la matrícula a nombre de un estudiante: el flujo es el mismo
        que usa el estudiante desde su cuenta, con las mismas validaciones.
      </p>

      {codeParam === undefined ? (
        SEARCH_FORM
      ) : (
        <StudentFlow codeParam={codeParam} params={params} success={success} />
      )}
    </div>
  )
}

async function StudentFlow({
  codeParam,
  params,
  success,
}: {
  codeParam: string
  params: Record<string, string | string[] | undefined>
  success: boolean
}) {
  const student = await getStudentByCode(codeParam)

  if (student === null) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          No hay ningún estudiante con el código <span className="font-semibold">{codeParam}</span>.
          Revisá el código o dalo de alta antes de matricular.
        </p>
        {SEARCH_FORM}
      </div>
    )
  }

  const terms = await getOfferTerms()
  const termParam = firstValue(params.ciclo)
  const selectedTerm =
    (termParam !== undefined
      ? terms.find((t) => t.id.toString() === termParam)
      : undefined) ?? resolveDefaultTerm(terms)

  if (selectedTerm === null) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
        Todavía no hay un ciclo con oferta académica. Volvé a consultar cuando
        Académico publique secciones.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {success && (
        <p className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          La matrícula quedó registrada y está pendiente de pago.
        </p>
      )}

      <StudentCard student={student} />

      <ExistingOrOffer
        studentId={student.id}
        studentCode={student.studentCode}
        schoolId={student.schoolId}
        term={selectedTerm}
        terms={terms}
        params={params}
      />
    </div>
  )
}

function StudentCard({
  student,
}: {
  student: NonNullable<Awaited<ReturnType<typeof getStudentByCode>>>
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
      <p className="text-sm text-gray-700">
        <span className="font-semibold text-gray-900">{student.studentCode}</span>{' '}
        — {student.firstName} {student.lastName} ·{' '}
        <span className="text-gray-500">{student.school.name}</span>
      </p>
      <span
        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
          student.status === StudentStatus.ENABLED
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-red-50 text-red-700 border-red-200'
        }`}
      >
        {student.status === StudentStatus.ENABLED ? 'Habilitado' : 'Inhabilitado'}
      </span>
      {student.status === StudentStatus.DISABLED && (
        <p className="text-xs text-red-600">
          La matrícula será rechazada mientras el estudiante esté inhabilitado.
        </p>
      )}
    </div>
  )
}

async function ExistingOrOffer({
  studentId,
  studentCode,
  schoolId,
  term,
  terms,
  params,
}: {
  studentId: bigint
  studentCode: string
  schoolId: bigint
  term: Awaited<ReturnType<typeof getOfferTerms>>[number]
  terms: Awaited<ReturnType<typeof getOfferTerms>>
  params: Record<string, string | string[] | undefined>
}) {
  // Decisión L4: una matrícula por ciclo; la existente bloquea y se muestra.
  const existing = await getEnrollmentForStudentTerm(studentId, term.id)

  if (existing !== null) {
    // F6 (S1): el pago activo se muestra también en la vista presencial,
    // para que Registraduría pueda indicarle el código al estudiante.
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
          El estudiante ya tiene una matrícula en este ciclo, así que una nueva
          quedó bloqueada.
        </p>
        <EnrollmentDetail enrollment={existing} payment={payment} />
      </div>
    )
  }

  const selectedIds = readSelectedSectionIds(params.secciones)

  if (selectedIds.length > 0) {
    return (
      <SelectionSummary
        studentCode={studentCode}
        term={term}
        selectedIds={selectedIds}
      />
    )
  }

  return (
    <OfferStep
      studentCode={studentCode}
      schoolId={schoolId}
      term={term}
      terms={terms}
      params={params}
    />
  )
}

/** Modo selección: filtro de escuela/ciclo + oferta con checkboxes. */
async function OfferStep({
  studentCode,
  schoolId,
  term,
  terms,
  params,
}: {
  studentCode: string
  schoolId: bigint
  term: Awaited<ReturnType<typeof getOfferTerms>>[number]
  terms: Awaited<ReturnType<typeof getOfferTerms>>
  params: Record<string, string | string[] | undefined>
}) {
  const schoolParam = firstValue(params.escuela)
  const schoolFilter =
    schoolParam !== undefined
      ? schoolParam === 'todas'
        ? null
        : parseId(schoolParam)
      : schoolId

  const [schools, sections] = await Promise.all([
    prisma.professionalSchool.findMany({ orderBy: { name: 'asc' } }),
    getTermOffer(term.id, schoolFilter),
  ])

  const selectedSchoolValue =
    schoolFilter !== null ? schoolFilter.toString() : 'todas'

  return (
    <div className="flex flex-col gap-4">
      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
      >
        <input type="hidden" name="codigo" value={studentCode} />
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-gray-700">Escuela</span>
          <select
            name="escuela"
            defaultValue={selectedSchoolValue}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="todas">Todas las escuelas</option>
            {schools.map((school) => (
              <option key={school.id.toString()} value={school.id.toString()}>
                {school.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-gray-700">Ciclo</span>
          <select
            name="ciclo"
            defaultValue={term.id.toString()}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            {terms.map((t) => (
              <option key={t.id.toString()} value={t.id.toString()}>
                {t.code} — {TERM_STATUS_LABELS[t.status]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-900"
        >
          Filtrar
        </button>
      </form>

      <form
        method="get"
        action="/registros/matricula"
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="codigo" value={studentCode} />
        <input type="hidden" name="ciclo" value={term.id.toString()} />
        <TermOffer sections={sections} selectable />
        <button
          type="submit"
          className="self-start rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Continuar con esta selección
        </button>
      </form>
    </div>
  )
}

/** Modo resumen: selección + importe + confirmación. */
async function SelectionSummary({
  studentCode,
  term,
  selectedIds,
}: {
  studentCode: string
  term: Awaited<ReturnType<typeof getOfferTerms>>[number]
  selectedIds: string[]
}) {
  const sections = await getSelectedSections(
    term.id,
    selectedIds.map((id) => BigInt(id)),
  )
  const dropped = sections.length < new Set(selectedIds).size

  if (sections.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
        Las secciones marcadas ya no están disponibles en este ciclo.{' '}
        <Link
          href={`/registros/matricula?codigo=${encodeURIComponent(studentCode)}`}
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          Volvé a armar la selección.
        </Link>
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

      <ConfirmPresencialForm
        studentCode={studentCode}
        termId={term.id.toString()}
        sectionIds={sections.map((section) => section.id.toString())}
      />

      <Link
        href={`/registros/matricula?codigo=${encodeURIComponent(studentCode)}`}
        className="text-sm font-medium text-gray-500 transition hover:text-gray-700"
      >
        ← Cambiar la selección
      </Link>
    </div>
  )
}
