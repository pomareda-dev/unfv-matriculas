// F6, T3 — POST /api/webhook/banco (RN-09/RN-10, S1/S3/S8/S10/S12/S13).
//
// Route Handler de Next 16 (Web Request/Response). El banco demo envía
// `{ paymentCode, amount, bankReference? }` firmado con HMAC-SHA256 del body
// crudo en `x-banco-signature` (hex). Orden de guardas:
//   1. Sin `BANCO_WEBHOOK_SECRET` → 500 fail-closed, sin tocar la base (S10).
//   2. Body mayor a 4 KiB → 413: se acota ANTES de leerlo completo para que
//      un body anónimo gigante no consuma memoria (R1-003).
//   3. Firma inválida → 401, sin efectos en la base (S10).
//   4. Payload malformado → 400; código inexistente → 404.
//   5. Estado no procesable → 409.
//   6. Monto incorrecto → 422: pago REJECTED histórico, matrícula de vuelta a
//      PENDING_PAYMENT y código nuevo para reintentar (S13).
//   7. Todo bien → 200: payment VALIDATED y matrícula CONFIRMED en la misma
//      transacción (S8), pasando por IN_PAYMENT_VALIDATION (S12).
// Un webhook repetido sobre un pago ya procesado es un 200 no-op idempotente.
// R1-001: la transacción toma los locks payment → enrollment en orden fijo
// antes de decidir, así dos notificaciones concurrentes del mismo código se
// serializan (sin lost updates ni deadlocks entre ramas).

import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import {
  BANCO_SIGNATURE_HEADER,
  ensureActivePaymentTx,
  parseBancoWebhookPayload,
  verifyBancoSignature,
} from '@/app/lib/pagos'

// El HMAC usa `node:crypto` (timing-safe): runtime Node.js obligatorio.
export const runtime = 'nodejs'

type WebhookOutcome = { status: number; body: Record<string, unknown> }

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status })
}

/** Tope de tamaño del body del webhook (R1-003): el payload real mide ~100 B. */
const MAX_BODY_BYTES = 4096

/**
 * Lee el body hasta `capBytes`. Devuelve null si el body (declarado o real)
 * supera el tope, cancelando el stream en cuanto se pasa (R1-003): el chequeo
 * corre ANTES de verificar la firma para que bodies anónimos gigantes no se
 * buffereen en memoria.
 */
async function readBodyWithCap(
  request: Request,
  capBytes: number,
): Promise<Uint8Array | null> {
  if (request.body === null) return new Uint8Array(0)

  const declared = request.headers.get('content-length')
  if (declared !== null && /^\d+$/.test(declared) && Number(declared) > capBytes) {
    return null
  }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done === true) break
    if (value === undefined) continue
    total += value.byteLength
    if (total > capBytes) {
      await reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }

  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

export async function POST(request: Request): Promise<Response> {
  // S10 (fail-closed): sin secreto configurado no se procesa nada.
  const secret = process.env.BANCO_WEBHOOK_SECRET
  if (secret === undefined || secret === '') {
    return json(500, {
      error: 'El webhook de banco no está configurado: falta BANCO_WEBHOOK_SECRET.',
    })
  }

  // R1-003: el tope corre antes de leer el body completo.
  const rawBody = await readBodyWithCap(request, MAX_BODY_BYTES)
  if (rawBody === null) {
    return json(413, {
      error: `Payload demasiado grande: el webhook del banco acepta como máximo ${MAX_BODY_BYTES} bytes.`,
    })
  }

  if (!verifyBancoSignature(rawBody, request.headers.get(BANCO_SIGNATURE_HEADER), secret)) {
    return json(401, { error: 'Firma HMAC inválida: el pago no fue procesado.' })
  }

  let body: unknown
  try {
    body = JSON.parse(Buffer.from(rawBody).toString('utf8')) as unknown
  } catch {
    return json(400, { error: 'Payload inválido: se esperaba JSON.' })
  }

  const parsed = parseBancoWebhookPayload(body)
  if (!parsed.ok) return json(400, { error: parsed.message })

  const { paymentCode, amount, bankReference } = parsed.payload

  const outcome = await prisma.$transaction<WebhookOutcome>(async (tx) => {
    // R1-001: locks en orden fijo (payment → enrollment). Toda notificación
    // del mismo código se serializa sobre la fila de payment antes de leer
    // estados; ninguna rama puede intercalar lectura sin lock con updates
    // cruzados (el orden single evita el deadlock de las dos ramas).
    const locked = await tx.$queryRaw<{ enrollmentId: string }[]>`
      SELECT "enrollmentId"::text AS "enrollmentId" FROM "payment"
      WHERE "paymentCode" = ${paymentCode} FOR UPDATE
    `
    if (locked.length === 0) {
      return {
        status: 404,
        body: { error: `No existe un pago con el código ${paymentCode}.` },
      }
    }
    // El segundo lock es común a ambas ramas y siempre se toma último: el
    // ensureActivePaymentTx del reintento re-lockea esta misma fila (mismo
    // tx, sin self-deadlock).
    await tx.$queryRaw`SELECT id FROM "enrollment" WHERE id = ${locked[0].enrollmentId} FOR UPDATE`

    const payment = await tx.payment.findUnique({
      where: { paymentCode },
      include: { enrollment: true },
    })
    if (payment === null) {
      // Inalcanzable con el lock tomado; guard defensivo.
      return {
        status: 404,
        body: { error: `No existe un pago con el código ${paymentCode}.` },
      }
    }

    const enrollment = payment.enrollment

    // Idempotencia: la notificación ya procesada no se vuelve a aplicar.
    if (
      payment.status !== PaymentStatus.PENDING &&
      enrollment.status === EnrollmentStatus.CONFIRMED
    ) {
      return {
        status: 200,
        body: {
          status: 'already_processed',
          paymentCode: payment.paymentCode,
          paymentStatus: payment.status,
          enrollmentCode: enrollment.code,
          enrollmentStatus: enrollment.status,
          bankReference: payment.bankReference,
        },
      }
    }

    if (payment.status !== PaymentStatus.PENDING) {
      return {
        status: 409,
        body: {
          error: `El pago ${payment.paymentCode} ya fue procesado (${payment.status}).`,
          paymentCode: payment.paymentCode,
          paymentStatus: payment.status,
          enrollmentStatus: enrollment.status,
        },
      }
    }

    // Solo una matrícula esperando pago admite la confirmación: CONFIRMED con
    // pago PENDING huérfano, IN_PAYMENT_VALIDATION o REJECTED no son
    // procesables desde el webhook (S12/S13).
    if (enrollment.status !== EnrollmentStatus.PENDING_PAYMENT) {
      return {
        status: 409,
        body: {
          error: `La matrícula ${enrollment.code} está en estado ${enrollment.status}: el pago no se puede procesar.`,
          paymentCode: payment.paymentCode,
          paymentStatus: payment.status,
          enrollmentStatus: enrollment.status,
        },
      }
    }

    // ── Monto incorrecto (S13): pago histórico REJECTED + reintento ────
    if (!payment.amount.equals(amount)) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.REJECTED,
          bankReference: bankReference ?? payment.bankReference,
        },
      })
      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: { status: EnrollmentStatus.PENDING_PAYMENT },
      })
      // El siguiente intento nace en la MISMA transacción (S13).
      const next = await ensureActivePaymentTx(tx, enrollment.id)
      if (!next.ok) {
        // No debería ocurrir (la matrícula acaba de quedar PENDING_PAYMENT):
        // si ocurre, se revierte todo en vez de dejar un pago sin reintento.
        throw new Error(next.message)
      }
      return {
        status: 422,
        body: {
          error: `El monto ${amount.toString()} no coincide con el importe de la matrícula ${enrollment.code}. Se generó un nuevo código de pago.`,
          paymentCode: payment.paymentCode,
          paymentStatus: PaymentStatus.REJECTED,
          enrollmentCode: enrollment.code,
          enrollmentStatus: EnrollmentStatus.PENDING_PAYMENT,
          nextPaymentCode: next.payment.paymentCode,
          expectedAmount: payment.amount.toString(),
        },
      }
    }

    // ── Confirmación (S8/S12): PENDING_PAYMENT → IN_PAYMENT_VALIDATION
    // → CONFIRMED, todo dentro de la transacción; el estado intermedio no
    // queda observable.
    await tx.enrollment.update({
      where: { id: enrollment.id },
      data: { status: EnrollmentStatus.IN_PAYMENT_VALIDATION },
    })
    const validated = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.VALIDATED,
        bankReference: bankReference ?? payment.bankReference,
      },
    })
    const confirmed = await tx.enrollment.update({
      where: { id: enrollment.id },
      data: { status: EnrollmentStatus.CONFIRMED },
    })

    return {
      status: 200,
      body: {
        status: 'confirmed',
        paymentCode: validated.paymentCode,
        paymentStatus: validated.status,
        enrollmentCode: confirmed.code,
        enrollmentStatus: confirmed.status,
        bankReference: validated.bankReference,
      },
    }
  })

  return json(outcome.status, outcome.body)
}
