// Tests de integración del webhook del banco (F6, T3 — S1/S3/S5/S8/S10/S12/S13).
// Se importa el Route Handler y se lo llama con un Request firmado con el
// mismo secreto: el camino real (HTTP + HMAC) sin levantar el servidor.

import { createHmac } from 'node:crypto'

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { POST } from '@/app/api/webhook/banco/route'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { ensureActivePayment } from '@/app/lib/pagos'
import {
  createEnrollmentRecord,
  createStudent,
  createTerm,
  resetDb,
} from './helpers'

const SECRET = 'secreto-webhook-banco-de-prueba'
const PREVIOUS_SECRET = process.env.BANCO_WEBHOOK_SECRET

beforeAll(() => {
  process.env.BANCO_WEBHOOK_SECRET = SECRET
})

afterAll(() => {
  if (PREVIOUS_SECRET === undefined) delete process.env.BANCO_WEBHOOK_SECRET
  else process.env.BANCO_WEBHOOK_SECRET = PREVIOUS_SECRET
})

beforeEach(resetDb)

function sign(rawBody: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex')
}

type RequestOptions = {
  /** Secreto con el que se firma (para probar firmas inválidas). */
  secret?: string
  /** Firma explícita; `null` envía el request sin el header. */
  signature?: string | null
  /** Body crudo alternativo (para payloads no-JSON). */
  rawBody?: string
}

function webhookRequest(payload: unknown, options: RequestOptions = {}): Request {
  const rawBody = options.rawBody ?? JSON.stringify(payload)
  const signature =
    options.signature === undefined ? sign(rawBody, options.secret) : options.signature
  const headers = new Headers({ 'content-type': 'application/json' })
  if (signature !== null) headers.set('x-banco-signature', signature)
  return new Request('http://localhost/api/webhook/banco', {
    method: 'POST',
    headers,
    body: rawBody,
  })
}

/** Matrícula PENDING_PAYMENT (ciclo 2026-I, fee 350) con su pago activo. */
async function pendingPaymentWorld(fee = 350) {
  const term = await createTerm({ code: '2026-I', enrollmentFee: fee })
  const student = await createStudent({ studentCode: '20230045' })
  const enrollment = await createEnrollmentRecord({
    studentId: student.id,
    termId: term.id,
    sectionIds: [],
    status: EnrollmentStatus.PENDING_PAYMENT,
  })
  const active = await ensureActivePayment(enrollment.id)
  if (!active.ok) throw new Error(active.message)
  return { term, student, enrollment, payment: active.payment }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>
}

describe('POST /api/webhook/banco — firma válida (S8/S12)', () => {
  it('confirms the enrollment end to end and stores the bank reference', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest({
        paymentCode: payment.paymentCode,
        amount: 350,
        bankReference: 'BCO-000123',
      }),
    )

    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(body).toMatchObject({
      status: 'confirmed',
      paymentStatus: PaymentStatus.VALIDATED,
      paymentCode: payment.paymentCode,
      enrollmentStatus: EnrollmentStatus.CONFIRMED,
    })

    const storedPayment = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(storedPayment.status).toBe(PaymentStatus.VALIDATED)
    expect(storedPayment.bankReference).toBe('BCO-000123')

    const storedEnrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollment.id },
    })
    // S12: IN_PAYMENT_VALIDATION es un paso interno; no queda observable.
    expect(storedEnrollment.status).toBe(EnrollmentStatus.CONFIRMED)
    expect(await prisma.payment.count({ where: { enrollmentId: enrollment.id } })).toBe(1)
  })

  it('is idempotent: a repeated confirmed notification is a 200 no-op', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()
    const payload = { paymentCode: payment.paymentCode, amount: '350', bankReference: 'BCO-1' }

    const first = await POST(webhookRequest(payload))
    const second = await POST(webhookRequest(payload))

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    const body = await readJson(second)
    expect(body).toMatchObject({
      status: 'already_processed',
      paymentStatus: PaymentStatus.VALIDATED,
      enrollmentStatus: EnrollmentStatus.CONFIRMED,
    })
    expect(await prisma.payment.count({ where: { enrollmentId: enrollment.id } })).toBe(1)
    const stored = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(stored.bankReference).toBe('BCO-1')
  })
})

describe('POST /api/webhook/banco — firma inválida (S5/S10)', () => {
  it('returns 401 signed with another secret and leaves the DB untouched', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest(
        { paymentCode: payment.paymentCode, amount: 350 },
        { secret: 'secreto-equivocado' },
      ),
    )

    expect(response.status).toBe(401)
    const storedPayment = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(storedPayment.status).toBe(PaymentStatus.PENDING)
    expect(storedPayment.bankReference).toBeNull()
    const storedEnrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollment.id },
    })
    expect(storedEnrollment.status).toBe(EnrollmentStatus.PENDING_PAYMENT)
  })

  it('returns 401 without the signature header', async () => {
    const { payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest(
        { paymentCode: payment.paymentCode, amount: 350 },
        { signature: null },
      ),
    )

    expect(response.status).toBe(401)
  })

  it('returns 401 for a malformed signature header', async () => {
    const { payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest(
        { paymentCode: payment.paymentCode, amount: 350 },
        { signature: 'no-es-hex' },
      ),
    )

    expect(response.status).toBe(401)
  })

  it('fails closed with 500 when BANCO_WEBHOOK_SECRET is missing (S10)', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()
    delete process.env.BANCO_WEBHOOK_SECRET
    try {
      // El body ni siquiera se procesa: se firma igual para probar el orden.
      const response = await POST(
        webhookRequest({ paymentCode: payment.paymentCode, amount: 350 }),
      )

      expect(response.status).toBe(500)
      const body = await readJson(response)
      expect(String(body.error)).toMatch(/BANCO_WEBHOOK_SECRET/)

      const storedPayment = await prisma.payment.findUniqueOrThrow({
        where: { paymentCode: payment.paymentCode },
      })
      expect(storedPayment.status).toBe(PaymentStatus.PENDING)
      const storedEnrollment = await prisma.enrollment.findUniqueOrThrow({
        where: { id: enrollment.id },
      })
      expect(storedEnrollment.status).toBe(EnrollmentStatus.PENDING_PAYMENT)
    } finally {
      process.env.BANCO_WEBHOOK_SECRET = SECRET
    }
  })
})

describe('POST /api/webhook/banco — monto incorrecto (S5/S13)', () => {
  it('rejects the payment, returns the enrollment to PENDING_PAYMENT and issues a new code', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 100, bankReference: 'BCO-ERR' }),
    )

    expect(response.status).toBe(422)
    const body = await readJson(response)
    expect(body).toMatchObject({
      paymentStatus: PaymentStatus.REJECTED,
      enrollmentStatus: EnrollmentStatus.PENDING_PAYMENT,
      nextPaymentCode: 'UNFV-20261-20230045-2',
    })

    const rejected = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(rejected.status).toBe(PaymentStatus.REJECTED)
    expect(rejected.bankReference).toBe('BCO-ERR')

    const storedEnrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollment.id },
    })
    expect(storedEnrollment.status).toBe(EnrollmentStatus.PENDING_PAYMENT)

    const attempts = await prisma.payment.findMany({
      where: { enrollmentId: enrollment.id },
      orderBy: { id: 'asc' },
    })
    expect(attempts).toHaveLength(2)
    expect(attempts[1].paymentCode).toBe('UNFV-20261-20230045-2')
    expect(attempts[1].status).toBe(PaymentStatus.PENDING)
    expect(attempts[1].amount.equals(storedEnrollment.amount)).toBe(true)
  })

  it('confirms the retry sent with the new code and the right amount', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()

    const rejectedResponse = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 100 }),
    )
    expect(rejectedResponse.status).toBe(422)
    const nextCode = (await readJson(rejectedResponse)).nextPaymentCode
    expect(typeof nextCode).toBe('string')

    const retry = await POST(
      webhookRequest({ paymentCode: nextCode as string, amount: '350.00', bankReference: 'BCO-OK' }),
    )

    expect(retry.status).toBe(200)
    const body = await readJson(retry)
    expect(body).toMatchObject({
      status: 'confirmed',
      paymentStatus: PaymentStatus.VALIDATED,
      enrollmentStatus: EnrollmentStatus.CONFIRMED,
    })

    const confirmed = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: nextCode as string },
    })
    expect(confirmed.status).toBe(PaymentStatus.VALIDATED)
    expect(confirmed.bankReference).toBe('BCO-OK')
    const storedEnrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollment.id },
    })
    expect(storedEnrollment.status).toBe(EnrollmentStatus.CONFIRMED)
  })
})

describe('POST /api/webhook/banco — payload y estados (S1/S3)', () => {
  it('returns 400 for a payload without paymentCode and leaves the DB untouched', async () => {
    const { payment } = await pendingPaymentWorld()

    const response = await POST(webhookRequest({ amount: 350 }))

    expect(response.status).toBe(400)
    const stored = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(stored.status).toBe(PaymentStatus.PENDING)
  })

  it('returns 400 for a non-JSON body', async () => {
    const response = await POST(webhookRequest(null, { rawBody: 'no-es-json' }))
    expect(response.status).toBe(400)
  })

  it('returns 400 for a non numeric amount', async () => {
    const { payment } = await pendingPaymentWorld()

    const response = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 'trescientos' }),
    )

    expect(response.status).toBe(400)
  })

  it('returns 404 for an unknown payment code', async () => {
    const response = await POST(
      webhookRequest({ paymentCode: 'UNFV-20261-NOEXISTE', amount: 350 }),
    )

    expect(response.status).toBe(404)
  })

  it('returns 409 when the payment was already rejected (retry needs the new code)', async () => {
    const { payment } = await pendingPaymentWorld()
    const rejected = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 100 }),
    )
    expect(rejected.status).toBe(422)

    const response = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 350 }),
    )

    expect(response.status).toBe(409)
    const stored = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: payment.paymentCode },
    })
    expect(stored.status).toBe(PaymentStatus.REJECTED)
  })

  it('returns 409 for a confirmed enrollment with an orphan PENDING payment', async () => {
    const { enrollment, payment } = await pendingPaymentWorld()
    const confirmed = await POST(
      webhookRequest({ paymentCode: payment.paymentCode, amount: 350 }),
    )
    expect(confirmed.status).toBe(200)

    // Pago huérfano: la matrícula ya quedó CONFIRMED con otro pago.
    await prisma.payment.create({
      data: {
        enrollmentId: enrollment.id,
        paymentCode: 'UNFV-20261-20230045-9',
        amount: 350,
        status: PaymentStatus.PENDING,
      },
    })

    const response = await POST(
      webhookRequest({ paymentCode: 'UNFV-20261-20230045-9', amount: 350 }),
    )

    expect(response.status).toBe(409)
    const stored = await prisma.payment.findUniqueOrThrow({
      where: { paymentCode: 'UNFV-20261-20230045-9' },
    })
    expect(stored.status).toBe(PaymentStatus.PENDING)
  })
})
