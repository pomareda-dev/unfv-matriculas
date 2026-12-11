import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import { TermOffer } from '@/app/components/term-offer'
import { prisma } from '@/app/lib/db'
import {
  getOfferTerms,
  getStudentForUser,
  getTermOffer,
  resolveDefaultTerm,
} from '@/app/lib/oferta'
import { getSessionUser } from '@/app/lib/session'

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

export default async function OfertaPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  const params = await searchParams
  const schoolParam = firstValue(params.escuela)
  const termParam = firstValue(params.ciclo)

  const student =
    user !== null ? await getStudentForUser(BigInt(user.id)) : null

  const [schools, terms] = await Promise.all([
    prisma.professionalSchool.findMany({ orderBy: { name: 'asc' } }),
    getOfferTerms(),
  ])

  // Ciclo (S3): el pedido explícito del selector o, por defecto, el activo.
  const selectedTerm =
    (termParam !== undefined
      ? terms.find((t) => t.id.toString() === termParam)
      : undefined) ?? resolveDefaultTerm(terms)

  // Escuela (S3): selector explícito o, por defecto, la del estudiante.
  const schoolFilter =
    schoolParam !== undefined
      ? schoolParam === 'todas'
        ? null
        : parseId(schoolParam)
      : student !== null
        ? student.schoolId
        : null

  const sections =
    selectedTerm !== null
      ? await getTermOffer(selectedTerm.id, schoolFilter)
      : []

  const selectedSchoolValue =
    schoolFilter !== null ? schoolFilter.toString() : 'todas'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Oferta académica</h1>
      </div>

      {student === null && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No encontramos tu registro de estudiante vinculado a esta cuenta, así
          que mostramos la oferta de todas las escuelas. Escribí a Registraduría
          para regularizar tu registro.
        </p>
      )}

      {terms.length > 0 ? (
        <form
          method="get"
          className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
        >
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
              defaultValue={selectedTerm !== null ? selectedTerm.id.toString() : ''}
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
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Consultar
          </button>
        </form>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
          Todavía no hay oferta académica publicada. Volvé a consultar cuando
          Académico registre secciones de un ciclo.
        </p>
      )}

      {selectedTerm !== null && (
        <p className="text-sm text-gray-600">
          Mostrando el ciclo{' '}
          <span className="font-semibold text-gray-900">{selectedTerm.code}</span>{' '}
          ({TERM_STATUS_LABELS[selectedTerm.status]}), matrícula del{' '}
          {formatTermDate(selectedTerm.enrollmentStart)} al{' '}
          {formatTermDate(selectedTerm.enrollmentEnd)}, importe{' '}
          {formatTermFee(selectedTerm.enrollmentFee)}.
        </p>
      )}

      {selectedTerm !== null && (
        <form method="get" action="/estudiante/matricula" className="flex flex-col gap-4">
          <input type="hidden" name="ciclo" value={selectedTerm.id.toString()} />
          <TermOffer sections={sections} selectable={student !== null} />
          {student !== null && (
            <button
              type="submit"
              className="self-start rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Matricularme con esta selección
            </button>
          )}
        </form>
      )}
    </div>
  )
}
