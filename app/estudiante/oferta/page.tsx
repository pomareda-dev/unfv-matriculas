import { WarningCircle } from '@phosphor-icons/react/dist/ssr'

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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/ui/native-select'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Id entero positivo desde un parámetro de la URL; null si falta o no sirve. */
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
      <header className="flex flex-col gap-1">
        <p className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
          Área del estudiante
        </p>
        <h1 className="type-display-2">Oferta académica</h1>
        <p className="type-caption text-muted-foreground">
          Secciones publicadas por escuela, con horarios y vacantes libres.
        </p>
      </header>

      {student === null && (
        <Alert>
          <WarningCircle />
          <AlertTitle>Sin registro de estudiante</AlertTitle>
          <AlertDescription>
            No encontramos tu registro de estudiante vinculado a esta cuenta, así
            que mostramos la oferta de todas las escuelas. Escribe a Registros
            para regularizar tu registro.
          </AlertDescription>
        </Alert>
      )}

      {terms.length > 0 ? (
        <form
          method="get"
          className="flex flex-wrap items-end gap-4 rounded-xl border border-border bg-card p-4"
        >
          <Field className="max-w-xs">
            <FieldLabel htmlFor="escuela">Escuela</FieldLabel>
            <NativeSelect
              id="escuela"
              name="escuela"
              defaultValue={selectedSchoolValue}
            >
              <option value="todas">Todas las escuelas</option>
              {schools.map((school) => (
                <option key={school.id.toString()} value={school.id.toString()}>
                  {school.name}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field className="max-w-xs">
            <FieldLabel htmlFor="ciclo">Ciclo</FieldLabel>
            <NativeSelect
              id="ciclo"
              name="ciclo"
              defaultValue={selectedTerm !== null ? selectedTerm.id.toString() : ''}
            >
              {terms.map((t) => (
                <option key={t.id.toString()} value={t.id.toString()}>
                  {t.code} — {TERM_STATUS_LABELS[t.status]}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Button type="submit" variant="outline">
            Consultar
          </Button>
        </form>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center type-body text-muted-foreground">
          Todavía no hay oferta académica publicada. Vuelve a consultar cuando el
          área académica registre secciones de un ciclo.
        </p>
      )}

      {selectedTerm !== null && (
        <p className="type-caption text-muted-foreground">
          Mostrando el ciclo{' '}
          <span className="font-semibold text-foreground">{selectedTerm.code}</span>{' '}
          ({TERM_STATUS_LABELS[selectedTerm.status]}), matrícula del{' '}
          {formatTermDate(selectedTerm.enrollmentStart)} al{' '}
          {formatTermDate(selectedTerm.enrollmentEnd)}, importe{' '}
          {formatTermFee(selectedTerm.enrollmentFee)}.
        </p>
      )}

      {selectedTerm !== null && (
        <form
          method="get"
          action="/estudiante/matricula"
          className="flex flex-col gap-4"
        >
          <input type="hidden" name="ciclo" value={selectedTerm.id.toString()} />
          <TermOffer sections={sections} selectable={student !== null} />
          {student !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-accent px-4 py-3">
              <p className="type-caption text-foreground">
                Marca tus secciones y confirma la matrícula: el importe y las
                vacantes se validan en el servidor.
              </p>
              <Button type="submit">Matricularme con esta selección</Button>
            </div>
          )}
        </form>
      )}
    </div>
  )
}
