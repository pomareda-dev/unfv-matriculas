import Link from 'next/link'

import { ArrowLeft, CheckCircle, Warning } from '@phosphor-icons/react/dist/ssr'

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from '@/app/academico/ciclos/term-format'
import {
  EnrollmentDetail,
  SelectedSectionsSummary,
  type ActivePaymentView,
} from '@/app/components/enrollment-views'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

import { ConfirmPresencialForm } from './confirm-form'
import { OfferFilterForm, type OfferFilterOption } from './offer-filter-form'
import { SearchStudentForm } from './search-form'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Id entero positivo desde un query param; null si falta o no sirve. */
function parseId(value: string | undefined): bigint | null {
  if (value === undefined || !/^\d+$/.test(value)) return null
  return BigInt(value)
}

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
      <header className="flex flex-col gap-2">
        <h1 className="type-display-2">Matrícula presencial</h1>
        <p className="type-caption text-muted-foreground">
          Registra la matrícula a nombre de un estudiante: el flujo es el mismo
          que usa el estudiante desde su cuenta, con las mismas validaciones.
        </p>
      </header>

      {codeParam === undefined ? (
        <SearchStudentForm />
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
        <Alert variant="destructive">
          <AlertDescription>
            No hay ningún estudiante con el código{' '}
            <span className="font-semibold">{codeParam}</span>. Revisa el código
            o dalo de alta antes de matricular.
          </AlertDescription>
        </Alert>
        <SearchStudentForm defaultCode={codeParam} />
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
      <Empty className="rounded-xl border border-dashed border-border bg-card">
        <EmptyHeader>
          <EmptyTitle>Todavía no hay un ciclo con oferta académica</EmptyTitle>
          <EmptyDescription>
            Vuelve a consultar cuando el área académica publique secciones.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {success && (
        <Alert className="border-success-surface bg-success-surface text-success">
          <CheckCircle aria-hidden="true" />
          <AlertDescription className="font-medium text-success">
            La matrícula quedó registrada y está pendiente de pago.
          </AlertDescription>
        </Alert>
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
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <p className="type-body text-muted-foreground">
        <span className="font-mono font-medium text-foreground">
          {student.studentCode}
        </span>{' '}
        — {student.firstName} {student.lastName} · {student.school.name}
      </p>
      <Badge
        variant={student.status === StudentStatus.ENABLED ? 'success' : 'secondary'}
      >
        {student.status === StudentStatus.ENABLED ? 'Habilitado' : 'Inhabilitado'}
      </Badge>
      {student.status === StudentStatus.DISABLED && (
        <p className="type-caption text-destructive">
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
    // para que Registros pueda indicarle el código al estudiante.
    let payment: ActivePaymentView | undefined
    if (existing.status === 'PENDING_PAYMENT') {
      const active = await ensureActivePayment(existing.id)
      if (active.ok) {
        payment = { code: active.payment.paymentCode, amount: active.payment.amount }
      }
    }
    return (
      <div className="flex flex-col gap-4">
        <Alert className="border-border bg-card">
          <AlertDescription>
            El estudiante ya tiene una matrícula en este ciclo, así que una
            nueva quedó bloqueada.
          </AlertDescription>
        </Alert>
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

  const schoolOptions: OfferFilterOption[] = schools.map((school) => ({
    value: school.id.toString(),
    label: school.name,
  }))

  const termOptions: OfferFilterOption[] = terms.map((t) => ({
    value: t.id.toString(),
    label: `${t.code} — ${TERM_STATUS_LABELS[t.status]}`,
  }))

  return (
    <div className="flex flex-col gap-4">
      <OfferFilterForm
        studentCode={studentCode}
        schools={schoolOptions}
        terms={termOptions}
        selectedSchool={selectedSchoolValue}
        selectedTerm={term.id.toString()}
      />

      <form
        method="get"
        action="/registros/matricula"
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="codigo" value={studentCode} />
        <input type="hidden" name="ciclo" value={term.id.toString()} />
        <TermOffer sections={sections} selectable />
        <Button type="submit" size="lg" className="self-start">
          Continuar con esta selección
        </Button>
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
      <Empty className="rounded-xl border border-dashed border-border bg-card">
        <EmptyHeader>
          <EmptyTitle>
            Las secciones marcadas ya no están disponibles en este ciclo
          </EmptyTitle>
          <EmptyDescription>
            <Link
              href={`/registros/matricula?codigo=${encodeURIComponent(studentCode)}`}
              className="font-medium underline underline-offset-4"
            >
              Vuelve a armar la selección
            </Link>
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {dropped && (
        <Alert className="border-border bg-card">
          <Warning aria-hidden="true" />
          <AlertDescription>
            Algunas secciones marcadas no pertenecen a este ciclo y fueron
            descartadas del resumen.
          </AlertDescription>
        </Alert>
      )}

      <SelectedSectionsSummary sections={sections} />

      <section
        aria-labelledby="importe-matricula"
        className="flex flex-col gap-2 rounded-xl border border-border bg-accent px-4 py-3"
      >
        <h2
          id="importe-matricula"
          className="type-caption font-semibold uppercase tracking-wide text-muted-foreground"
        >
          Importe de la matrícula
        </h2>
        <p className="type-body text-foreground">
          Ciclo <span className="font-mono font-medium">{term.code}</span> (
          {TERM_STATUS_LABELS[term.status]}, del{' '}
          {formatTermDate(term.enrollmentStart)} al{' '}
          {formatTermDate(term.enrollmentEnd)}):{' '}
          <span className="font-bold">{formatTermFee(term.enrollmentFee)}</span>.
        </p>
        <p className="type-caption text-muted-foreground">
          El monto se fija al registrar la matrícula.
        </p>
      </section>

      <ConfirmPresencialForm
        studentCode={studentCode}
        termId={term.id.toString()}
        sectionIds={sections.map((section) => section.id.toString())}
      />

      <Link
        href={`/registros/matricula?codigo=${encodeURIComponent(studentCode)}`}
        className="inline-flex w-fit items-center gap-2 type-caption text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Cambiar la selección
      </Link>
    </div>
  )
}
