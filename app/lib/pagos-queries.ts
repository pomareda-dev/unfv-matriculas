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

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'bg-amber-50 text-amber-700 border-amber-200',
  [PaymentStatus.VALIDATED]: 'bg-green-50 text-green-700 border-green-200',
  [PaymentStatus.REJECTED]: 'bg-red-50 text-red-700 border-red-200',
}

/** Pago por su código, con matrícula, estudiante y ciclo (banco demo). */
export async function getPaymentByCode(paymentCode: string) {
  return prisma.payment.findUnique({
    where: { paymentCode },
    include: {
      enrollment: {
        include: {
          student: { select: { studentCode: true, firstName: true, lastName: true } },
          term: { select: { code: true } },
        },
      },
    },
  })
}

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
