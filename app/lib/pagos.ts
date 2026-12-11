import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { Prisma } from '@/app/generated/prisma/client'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'

import { prisma } from './db'

/**
 * F6 — Pagos (RF-08, RN-08/09/10).
 *
 * Piezas puras y transaccionales del pago:
 *  - `buildPaymentCode`: código de pago derivado de ciclo + estudiante, con
 *    sufijo de intento (S7/S13).
 *  - `ensureActivePayment`: crea o recupera el pago PENDING de una matrícula
 *    bajo `SELECT … FOR UPDATE` de su fila (evita dos intentos activos).
 *  - Firmado/verificado HMAC y parseo del payload del webhook del banco
 *    (S10): el Route Handler solo orquesta.
 *
 * Los mensajes y errores son user-facing: van en español por convención.
 */

// ── Código de pago (S7/S13) ──────────────────────────────────────────

/** Prefijo institucional del código de pago (RN-08). */
export const PAYMENT_CODE_PREFIX = 'UNFV'

const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10 }

/** Romanos aditivos/sustractivos simples (I, II, III, IV, …, X). */
function romanToNumber(value: string): number | null {
  let total = 0
  for (let index = 0; index < value.length; index += 1) {
    const current = ROMAN_VALUES[value[index]]
    if (current === undefined) return null
    const next = ROMAN_VALUES[value[index + 1]]
    total += next !== undefined && current < next ? -current : current
  }
  return total > 0 ? total : null
}

/**
 * Normaliza el código de ciclo para el código de pago: `2026-I` → `20261`
 * (S7). El sufijo romano del ciclo pasa a dígito; el resto de separadores
 * se descartan (`2026 A` → `2026A`, `20261` queda igual).
 */
export function normalizeTermCode(termCode: string): string {
  const parts = termCode
    .trim()
    .toUpperCase()
    .split(/[^0-9A-Z]+/)
    .filter((part) => part !== '')
  if (parts.length === 0) return ''

  const lastIndex = parts.length - 1
  const last = parts[lastIndex]
  const roman = parts.length > 1 && /^[IVX]+$/.test(last) ? romanToNumber(last) : null
  if (roman !== null) parts[lastIndex] = String(roman)

  return parts.join('')
}

/**
 * Código de pago (S7): `UNFV-<ciclo normalizado>-<estudiante>`; desde el
 * segundo intento se agrega `-2`, `-3`, … (S13: el reintento por monto
 * incorrecto genera un código nuevo).
 */
export function buildPaymentCode(termCode: string, studentCode: string, attempt = 1): string {
  if (!Number.isInteger(attempt) || attempt < 1) {
    throw new Error('El número de intento de pago debe ser un entero positivo (desde 1).')
  }
  const base = `${PAYMENT_CODE_PREFIX}-${normalizeTermCode(termCode)}-${studentCode}`
  return attempt === 1 ? base : `${base}-${attempt}`
}

// ── Pago activo de una matrícula (S9/S13) ────────────────────────────

export type ActivePayment = {
  paymentId: string
  paymentCode: string
  /** Importe del pago en texto decimal exacto (copia de `enrollment.amount`). */
  amount: string
  status: PaymentStatus
  /** Intento 1..N dentro de la matrícula (S13). */
  attempt: number
}

export type EnsureActivePaymentFailure = 'ENROLLMENT_NOT_FOUND' | 'NOT_PAYABLE'

export type EnsureActivePaymentResult =
  | { ok: true; payment: ActivePayment }
  | { ok: false; code: EnsureActivePaymentFailure; message: string }

function toActivePayment(
  payment: { id: bigint; paymentCode: string; amount: Prisma.Decimal; status: PaymentStatus },
  attempt: number,
): ActivePayment {
  return {
    paymentId: payment.id.toString(),
    paymentCode: payment.paymentCode,
    amount: payment.amount.toString(),
    status: payment.status,
    attempt,
  }
}

/**
 * Crea o recupera el pago activo (`PENDING`) de una matrícula dentro de una
 * transacción ya abierta. Se usa desde el webhook al rechazar un pago
 * (S13: nuevo intento en la misma transacción).
 *
 * El `SELECT … FOR UPDATE` de la fila de matrícula (mismo patrón que
 * `matricula-service`) serializa dos intentos concurrentes de la misma
 * matrícula: el segundo ve el pago del primero y lo devuelve en vez de
 * crear un duplicado.
 */
export async function ensureActivePaymentTx(
  tx: Prisma.TransactionClient,
  enrollmentId: bigint,
): Promise<EnsureActivePaymentResult> {
  const locked = await tx.$queryRaw<{ id: bigint }[]>`
    SELECT id FROM "enrollment" WHERE id = ${enrollmentId.toString()} FOR UPDATE
  `
  if (locked.length === 0) {
    return { ok: false, code: 'ENROLLMENT_NOT_FOUND', message: 'La matrícula no existe.' }
  }

  const enrollment = await tx.enrollment.findUniqueOrThrow({
    where: { id: enrollmentId },
    include: {
      term: { select: { code: true } },
      student: { select: { studentCode: true } },
      payments: {
        select: { id: true, paymentCode: true, amount: true, status: true },
        orderBy: { id: 'asc' },
      },
    },
  })

  // S13: la matrícula REJECTED queda fuera del alcance de pagos.
  if (enrollment.status === EnrollmentStatus.REJECTED) {
    return {
      ok: false,
      code: 'NOT_PAYABLE',
      message: `La matrícula ${enrollment.code} fue rechazada: no admite pagos.`,
    }
  }
  if (enrollment.status === EnrollmentStatus.CONFIRMED) {
    return {
      ok: false,
      code: 'NOT_PAYABLE',
      message: `La matrícula ${enrollment.code} ya está confirmada: no requiere otro pago.`,
    }
  }

  const pendingIndex = enrollment.payments.findIndex(
    (payment) => payment.status === PaymentStatus.PENDING,
  )
  if (pendingIndex >= 0) {
    return { ok: true, payment: toActivePayment(enrollment.payments[pendingIndex], pendingIndex + 1) }
  }

  // El intento siguiente cuenta los pagos históricos de la matrícula (S13).
  const attempt = enrollment.payments.length + 1
  const created = await tx.payment.create({
    data: {
      enrollmentId: enrollment.id,
      paymentCode: buildPaymentCode(
        enrollment.term.code,
        enrollment.student.studentCode,
        attempt,
      ),
      amount: enrollment.amount, // S9: `payment.amount` copia `enrollment.amount`.
      status: PaymentStatus.PENDING,
    },
  })

  return { ok: true, payment: toActivePayment(created, attempt) }
}

/**
 * Variante autónoma: abre su propia transacción, bloquea la matrícula y
 * devuelve su pago `PENDING` (creándolo si no existe). La usa la vista del
 * estudiante y cualquier llamada fuera del webhook.
 */
export async function ensureActivePayment(
  enrollmentId: bigint,
): Promise<EnsureActivePaymentResult> {
  return prisma.$transaction((tx) => ensureActivePaymentTx(tx, enrollmentId))
}

// ── Firma HMAC del webhook (S10) ─────────────────────────────────────

/** Header donde viaja la firma HMAC-SHA256 en hex (RN-09). */
export const BANCO_SIGNATURE_HEADER = 'x-banco-signature'

/**
 * Verifica la firma en tiempo constante (S10). Fail-closed: sin header, con
 * formato distinto de 64 hex o con dígitos distintos, devuelve false.
 * Se comparan bytes, así que `timingSafeEqual` recibe buffers del mismo
 * largo (la longitud se valida antes).
 */
export function verifyBancoSignature(
  rawBody: Uint8Array | string,
  signature: string | null,
  secret: string,
): boolean {
  if (signature === null) return false
  const provided = signature.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(provided)) return false
  const expected = createHmac('sha256', secret).update(rawBody).digest()
  return timingSafeEqual(expected, Buffer.from(provided, 'hex'))
}

// ── Payload del webhook (S1/S8) ──────────────────────────────────────

export type BancoWebhookPayload = {
  paymentCode: string
  amount: Prisma.Decimal
  bankReference: string | null
}

export type ParsedBancoPayload =
  | { ok: true; payload: BancoWebhookPayload }
  | { ok: false; message: string }

const PAYMENT_CODE_MAX_LENGTH = 100
const BANK_REFERENCE_MAX_LENGTH = 100
const DECIMAL_TEXT = /^\d+(?:\.\d+)?$/

/**
 * Valida `{ paymentCode, amount, bankReference? }`. El monto se convierte a
 * `Decimal` desde texto (nunca aritmética de float) y debe ser positivo.
 */
export function parseBancoWebhookPayload(body: unknown): ParsedBancoPayload {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, message: 'Payload inválido: se esperaba un objeto JSON.' }
  }

  const record = body as Record<string, unknown>

  const rawCode = record.paymentCode
  if (typeof rawCode !== 'string' || rawCode.trim() === '') {
    return { ok: false, message: 'Payload inválido: falta el campo paymentCode.' }
  }
  const paymentCode = rawCode.trim()
  if (paymentCode.length > PAYMENT_CODE_MAX_LENGTH) {
    return { ok: false, message: 'Payload inválido: paymentCode es demasiado largo.' }
  }

  const rawAmount = record.amount
  let amountText: string
  if (typeof rawAmount === 'number') {
    if (!Number.isFinite(rawAmount)) {
      return { ok: false, message: 'Payload inválido: el monto no es un número válido.' }
    }
    amountText = String(rawAmount)
  } else if (typeof rawAmount === 'string') {
    amountText = rawAmount.trim()
  } else {
    return { ok: false, message: 'Payload inválido: falta el campo amount.' }
  }
  if (!DECIMAL_TEXT.test(amountText)) {
    return { ok: false, message: 'Payload inválido: el monto debe ser un decimal positivo.' }
  }
  const amount = new Prisma.Decimal(amountText)
  if (amount.lte(0)) {
    return { ok: false, message: 'Payload inválido: el monto debe ser mayor que cero.' }
  }

  const rawReference = record.bankReference
  let bankReference: string | null = null
  if (rawReference !== undefined && rawReference !== null) {
    if (typeof rawReference !== 'string') {
      return { ok: false, message: 'Payload inválido: bankReference debe ser texto.' }
    }
    const trimmed = rawReference.trim()
    if (trimmed.length > BANK_REFERENCE_MAX_LENGTH) {
      return { ok: false, message: 'Payload inválido: bankReference es demasiado largo.' }
    }
    bankReference = trimmed === '' ? null : trimmed
  }

  return { ok: true, payload: { paymentCode, amount, bankReference } }
}
