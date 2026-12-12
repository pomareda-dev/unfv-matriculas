import Link from 'next/link'

import { CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr'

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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Área del estudiante
          </p>
          <h1 className="type-display-2">Tu matrícula</h1>
          <p className="type-caption text-muted-foreground">
            Estado de tu matrícula del ciclo y confirmación de una nueva
            selección de secciones.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/estudiante/oferta" />}
        >
          ← Volver a la oferta
        </Button>
      </header>

      {student === null && (
        <Alert>
          <WarningCircle />
          <AlertTitle>Sin registro de estudiante</AlertTitle>
          <AlertDescription>
            No encontramos tu registro de estudiante vinculado a esta cuenta, así
            que no podemos matricularte. Escribe a Registros para regularizar tu
            registro.
          </AlertDescription>
        </Alert>
      )}

      {selectedTerm === null && (
        <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center type-body text-muted-foreground">
          Todavía no hay un ciclo con oferta académica. Vuelve a consultar cuando
          el área académica publique secciones.
        </p>
      )}

      {success && student !== null && selectedTerm !== null && (
        <Alert className="border-transparent bg-success-surface">
          <CheckCircle />
          <AlertTitle className="text-success">Matrícula registrada</AlertTitle>
          <AlertDescription className="text-success">
            Tu matrícula quedó registrada y está pendiente de pago.
          </AlertDescription>
        </Alert>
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
        <p className="rounded-xl border border-border bg-muted px-4 py-3 type-caption text-foreground">
          Ya tienes una matrícula registrada en este ciclo, así que una nueva
          quedó bloqueada. Si algo está mal, escribe a Registros.
        </p>
        <EnrollmentDetail enrollment={existing} payment={payment} />
      </div>
    )
  }

  const selectedIds = readSelectedSectionIds(params.secciones)

  if (selectedIds.length === 0) {
    return (
      <EmptyState
        message="Todavía no elegiste secciones para matricularte. Ve a la oferta académica, marca las secciones y confirma tu matrícula."
        actionLabel="Elegir secciones"
      />
    )
  }

  const sectionIds = selectedIds.map((id) => BigInt(id))
  const sections = await getSelectedSections(term.id, sectionIds)
  const dropped = sections.length < new Set(selectedIds).size

  if (sections.length === 0) {
    return (
      <EmptyState
        message="Las secciones que marcaste ya no están disponibles en este ciclo. Vuelve a armar tu selección en la oferta académica."
        actionLabel="Volver a la oferta"
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {dropped && (
        <Alert>
          <AlertDescription>
            Algunas secciones marcadas no pertenecen a este ciclo y fueron
            descartadas del resumen.
          </AlertDescription>
        </Alert>
      )}

      <SelectedSectionsSummary sections={sections} />

      <p className="type-caption text-muted-foreground">
        Importe de la matrícula del ciclo{' '}
        <span className="font-semibold text-foreground">{term.code}</span> (
        {TERM_STATUS_LABELS[term.status]}, del {formatTermDate(term.enrollmentStart)} al{' '}
        {formatTermDate(term.enrollmentEnd)}):{' '}
        <span className="font-semibold text-foreground">
          {formatTermFee(term.enrollmentFee)}
        </span>
        . El monto se fija al registrar la matrícula.
      </p>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="type-display-1">Confirmar matrícula</CardTitle>
          <CardDescription>
            Al confirmar, la matrícula queda registrada y pendiente de pago.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConfirmEnrollmentForm
            termId={term.id.toString()}
            sectionIds={sections.map((section) => section.id.toString())}
          />
        </CardContent>
      </Card>
    </div>
  )
}

/** Estado vacío con un único paso siguiente hacia la oferta. */
function EmptyState({ message, actionLabel }: { message: string; actionLabel: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
      <p className="type-caption max-w-prose text-muted-foreground">{message}</p>
      <Button
        nativeButton={false}
        render={<Link href="/estudiante/oferta" />}
      >
        {actionLabel}
      </Button>
    </div>
  )
}
