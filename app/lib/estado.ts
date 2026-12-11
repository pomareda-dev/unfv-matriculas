import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'

/**
 * F7 — Timeline de la matrícula (S1, S4, S8).
 *
 * Función pura: reconstruye el historial de una matrícula desde los datos
 * existentes (matrícula + intentos de pago), sin migraciones nuevas y sin
 * fechas (S8: `Enrollment`/`Payment` no tienen timestamps). El orden es
 * lógico: registro → intentos de pago por `id` → estado actual.
 *
 * Este módulo no importa `server-only` ni Prisma: lo usan el dashboard
 * (`/estudiante`) y los tests unit. Los estilos de presentación viven en la
 * página; aquí solo el contenido del evento.
 */

/** Estado de pago con su etiqueta en español (mismo texto que /tesoreria). */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'Pendiente',
  [PaymentStatus.VALIDATED]: 'Validado',
  [PaymentStatus.REJECTED]: 'Rechazado',
}

/** Nota del intento rechazado: el reintento usa un código nuevo (S13 de F6). */
export const RETRY_NOTE = 'Se generó un nuevo código para reintentar'

/** Evento de cierre según el estado actual de la matrícula. */
const CLOSING_EVENTS: Record<EnrollmentStatus, { title: string; detail: string }> = {
  [EnrollmentStatus.CONFIRMED]: {
    title: 'Matrícula confirmada',
    detail: 'Tu matrícula quedó confirmada: la ficha imprimible ya está disponible.',
  },
  [EnrollmentStatus.PENDING_PAYMENT]: {
    title: 'Pendiente de pago',
    detail:
      'La matrícula espera el pago del ciclo: presentá el código de pago en el banco demo para confirmarla.',
  },
  [EnrollmentStatus.IN_PAYMENT_VALIDATION]: {
    title: 'En validación de pago',
    detail: 'El banco recibió el pago y Tesorería está validando la referencia bancaria.',
  },
  [EnrollmentStatus.REJECTED]: {
    title: 'Matrícula rechazada',
    detail:
      'El pago no se pudo validar y la matrícula quedó rechazada. Escribí a Registraduría para regularizarla.',
  },
}

/**
 * Cierre alternativo para `PENDING_PAYMENT` sin intento activo (R3-001):
 * el código se genera en la sección Matrícula; decir "presentalo en el
 * banco demo" sin código emitido contradecía al fallback del dashboard.
 */
const PENDING_PAYMENT_WITHOUT_CODE = {
  title: 'Pendiente de pago',
  detail: 'La matrícula espera el pago del ciclo: generá tu código de pago en la sección Matrícula.',
}

/** Intento de pago, en el shape serializable que consume el builder. */
export type TimelinePaymentInput = {
  id: bigint | number | string
  paymentCode: string
  status: PaymentStatus
  bankReference: string | null
}

/** Matrícula, en el shape serializable que consume el builder. */
export type TimelineEnrollmentInput = {
  code: string
  status: EnrollmentStatus
  termCode: string
  payments: TimelinePaymentInput[]
}

export type TimelineEventKind = 'ENROLLMENT' | 'PAYMENT' | 'STATUS'

export type TimelineEvent = {
  /** Clave estable para `key` de React. */
  key: string
  kind: TimelineEventKind
  title: string
  detail: string
  /** Solo en eventos de pago: la vista colorea el marcador con él. */
  paymentStatus?: PaymentStatus
}

/** Orden numérico de `id` sin perder precisión de BigInt. */
function paymentIdValue(id: bigint | number | string): bigint {
  return typeof id === 'bigint' ? id : BigInt(typeof id === 'number' ? Math.trunc(id) : id)
}

/** Evento de un intento de pago: código, estado en español y referencia. */
function paymentEvent(payment: TimelinePaymentInput, attempt: number): TimelineEvent {
  const sentences = [
    [
      `Código ${payment.paymentCode}`,
      PAYMENT_STATUS_LABELS[payment.status],
      ...(payment.bankReference !== null && payment.bankReference.trim() !== ''
        ? [`referencia bancaria ${payment.bankReference.trim()}`]
        : []),
    ].join(' · '),
  ]
  // S13 (F6): el rechazo por monto incorrecto emite un código nuevo.
  if (payment.status === PaymentStatus.REJECTED) sentences.push(RETRY_NOTE)

  return {
    key: `payment-${paymentIdValue(payment.id).toString()}`,
    kind: 'PAYMENT',
    title: `Intento de pago ${attempt}`,
    detail: `${sentences.join('. ')}.`,
    paymentStatus: payment.status,
  }
}

/**
 * Timeline de una matrícula (S4): registro, un evento por intento de pago
 * ordenado por `id`, y cierre según el estado actual. Sin fechas (S8): la
 * página agrega el link a `/banco-demo` cuando corresponde.
 */
export function buildEnrollmentTimeline(
  enrollment: TimelineEnrollmentInput,
): TimelineEvent[] {
  const payments = [...(enrollment.payments ?? [])].sort((a, b) => {
    const left = paymentIdValue(a.id)
    const right = paymentIdValue(b.id)
    return left < right ? -1 : left > right ? 1 : 0
  })

  const closing =
    enrollment.status === EnrollmentStatus.PENDING_PAYMENT &&
    !payments.some((payment) => payment.status === PaymentStatus.PENDING)
      ? PENDING_PAYMENT_WITHOUT_CODE
      : CLOSING_EVENTS[enrollment.status]

  return [
    {
      key: 'enrollment-registered',
      kind: 'ENROLLMENT',
      title: 'Matrícula registrada',
      detail: `Matrícula ${enrollment.code} del ciclo ${enrollment.termCode}.`,
    },
    ...payments.map((payment, index) => paymentEvent(payment, index + 1)),
    {
      key: `status-${enrollment.status}`,
      kind: 'STATUS',
      title: closing.title,
      detail: closing.detail,
    },
  ]
}
