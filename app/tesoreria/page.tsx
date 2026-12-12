import Link from 'next/link'

import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { PaymentStatus } from '@/app/generated/prisma/enums'
import {
  PAYMENT_STATUS_LABELS,
  listPayments,
} from '@/app/lib/pagos-queries'
import { getOfferTerms } from '@/app/lib/oferta'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { PaymentFilters, type PaymentFilterOption } from './payment-filters'

/**
 * F6, T5 — Tesorería (S4): listado y supervisión de pagos. Solo lectura: las
 * transiciones de pago son automáticas vía webhook (RN-09/RN-10); acá se
 * observa el estado de cada intento, con filtros por estado y ciclo.
 */

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Variante semántica del badge por estado (el texto siempre es visible). */
const PAYMENT_BADGE_VARIANTS: Record<
  PaymentStatus,
  'success' | 'secondary' | 'destructive'
> = {
  [PaymentStatus.PENDING]: 'secondary',
  [PaymentStatus.VALIDATED]: 'success',
  [PaymentStatus.REJECTED]: 'destructive',
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function parseStatus(value: string | undefined): PaymentStatus | undefined {
  return value === 'PENDING' || value === 'VALIDATED' || value === 'REJECTED' ? value : undefined
}

export default async function TesoreriaPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const status = parseStatus(firstValue(params.estado))
  const termParam = firstValue(params.ciclo)
  const termId =
    termParam !== undefined && /^\d+$/.test(termParam) ? BigInt(termParam) : undefined

  const [terms, payments] = await Promise.all([
    getOfferTerms(),
    listPayments({ status, termId }),
  ])

  const statusOptions: PaymentFilterOption[] = Object.entries(
    PAYMENT_STATUS_LABELS,
  ).map(([value, label]) => ({ value, label }))

  const termOptions: PaymentFilterOption[] = terms.map((term) => ({
    value: term.id.toString(),
    label: term.code,
  }))

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Pagos</h1>
          <p className="type-caption text-muted-foreground">
            Supervisión de los pagos que llegan del webhook del banco demo
            (RN-09). Esta vista no modifica pagos.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={<Link href="/banco-demo" />}
        >
          Abrir el banco demo
        </Button>
      </header>

      <p className="type-body text-muted-foreground">
        Cada pago llega del webhook del banco demo (RN-09): los montos correctos
        confirman la matrícula (RN-10) y los incorrectos dejan el intento
        rechazado con un código nuevo para reintentar.
      </p>

      <PaymentFilters
        status={status ?? ''}
        termId={termId === undefined ? '' : termId.toString()}
        statusOptions={statusOptions}
        termOptions={termOptions}
      />

      {payments.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-border bg-card">
          <EmptyHeader>
            <EmptyTitle>No hay pagos que coincidan con el filtro</EmptyTitle>
            <EmptyDescription>
              Ajusta el estado o el ciclo para ver otros intentos de pago.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <section
          aria-labelledby="lista-pagos"
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 id="lista-pagos" className="type-label">
              Pagos registrados
            </h2>
            <Badge variant="secondary">{payments.length} en la vista</Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Estudiante</TableHead>
                <TableHead>Matrícula</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Referencia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id.toString()}>
                  <TableCell className="font-mono text-xs font-medium">
                    {payment.paymentCode}
                  </TableCell>
                  <TableCell>
                    {payment.enrollment.student.firstName}{' '}
                    {payment.enrollment.student.lastName}{' '}
                    <span className="font-mono text-xs text-muted-foreground">
                      ({payment.enrollment.student.studentCode})
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {payment.enrollment.code}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {payment.enrollment.term.code}
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatTermFee(payment.amount)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={PAYMENT_BADGE_VARIANTS[payment.status]}>
                      {PAYMENT_STATUS_LABELS[payment.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {payment.bankReference ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  )
}
