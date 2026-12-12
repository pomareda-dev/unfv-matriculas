import 'server-only'

import { PaymentStatus } from '@/app/generated/prisma/enums'

import { prisma } from './db'

/**
 * F6 — Consultas de pagos para las vistas (RF-08/09/10).
 *
 * Solo lectura: las transiciones de estado viven en el webhook
 * (`app/api/webhook/banco`) y en `app/lib/pagos.ts`.
 */

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'Pendiente',
  [PaymentStatus.VALIDATED]: 'Validado',
  [PaymentStatus.REJECTED]: 'Rechazado',
}

/**
 * Clases del estado de pago sobre un `Badge` (docs/DESIGN.md):
 * superficies semánticas con etiqueta textual, nunca solo color.
 */
export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'border-border bg-muted text-foreground',
  [PaymentStatus.VALIDATED]: 'border-transparent bg-success-surface text-success',
  [PaymentStatus.REJECTED]:
    'border-destructive/40 bg-destructive/10 text-destructive',
}

/** Filtros del listado de /tesoreria (S4). */
export type PaymentListFilters = {
  status?: PaymentStatus
  termId?: bigint
}

/** Pagos para /tesoreria: filtros opcionales por estado y ciclo (S4). */
export async function listPayments(filters: PaymentListFilters) {
  return prisma.payment.findMany({
    where: {
      ...(filters.status === undefined ? {} : { status: filters.status }),
      ...(filters.termId === undefined ? {} : { enrollment: { termId: filters.termId } }),
    },
    include: {
      enrollment: {
        include: {
          student: { select: { studentCode: true, firstName: true, lastName: true } },
          term: { select: { code: true } },
        },
      },
    },
    orderBy: { id: 'desc' },
  })
}
