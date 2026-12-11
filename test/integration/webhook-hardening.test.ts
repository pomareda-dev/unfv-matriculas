// Tests de endurecimiento del webhook del banco (F6, follow-ups de la
// revisión nativa review-125be2bacd01051a):
//  - R1-001: notificaciones concurrentes del mismo código de pago no
//    deben ni deadlockear (500) ni corromper el estado (lost update).
//  - R1-003: el body se acota ANTES de leerlo y verificar la firma.

import { createHmac } from 'node:crypto'

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { POST } from '@/app/api/webhook/banco/route'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { ensureActivePayment } from '@/app/lib/pagos'

import { createEnrollmentRecord, createStudent, createTerm, resetDb } from './helpers'

const SECRET = 'secreto-webhook-banco-de-prueba'
const PREVIOUS_SECRET = process.env.BANCO_WEBHOOK_SECRET
const BASE = 'http://localhost/api/webhook/banco'

beforeAll(() => {
  process.env.BANCO_WEBHOOK_SECRET = SECRET
})

afterAll(() => {
  if (PREVIOUS_SECRET === undefined) delete process.env.BANCO_WEBHOOK_SECRET
  else process.env.BANCO_WEBHOOK_SECRET = PREVIOUS_SECRET
})

beforeEach(resetDb)

function sign(rawBody: string): string {
  return createHmac('sha256', SECRET).update(rawBody).digest('hex')
}

function signedPost(rawBody: string): Request {
  return new Request(BASE, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-banco-signature': sign(rawBody),
    },
    body: rawBody,
  })
}

/** Matrícula PENDING_PAYMENT (ciclo y estudiante únicos por llamada) con su pago activo. */
async function pendingWorld(fee = 350, suffix = '') {
  const term = await createTerm({ code: `2026-I${suffix}`, enrollmentFee: fee })
  const student = await createStudent({ studentCode: `20230045${suffix}` })
  const enrollment = await createEnrollmentRecord({
    studentId: student.id,
    termId: term.id,
    sectionIds: [],
    status: EnrollmentStatus.PENDING_PAYMENT,
  })
  const active = await ensureActivePayment(enrollment.id)
  if (!active.ok) throw new Error(active.message)
  return { enrollment, payment: active.payment, fee }
}

describe('R1-001: notificaciones concurrentes del mismo código', () => {
  it('serialize without 500s or corrupted state (several rounds)', async () => {
    for (let round = 0; round < 10; round += 1) {
      const { enrollment, payment, fee } = await pendingWorld(350, `-r${round}`)

      const correct = JSON.stringify({ paymentCode: payment.paymentCode, amount: fee })
      const wrong = JSON.stringify({ paymentCode: payment.paymentCode, amount: 1 })

      const [resCorrect, resWrong] = await Promise.all([
        POST(signedPost(correct)),
        POST(signedPost(wrong)),
      ])

      // Sin deadlocks ni errores no manejados.
      for (const response of [resCorrect, resWrong]) {
        expect([200, 409, 422], `ronda ${round}`).toContain(response.status)
      }

      // Estado final consistente: o la correcta ganó y no hay reintento
      // huérfano, o la incorrecta ganó y dejó REJECTED + reintento PENDING.
      const final = await prisma.enrollment.findUniqueOrThrow({
        where: { id: enrollment.id },
        include: { payments: { orderBy: { id: 'asc' } } },
      })
      const statuses = final.payments.map((p) => p.status)

      const confirmedClean =
        final.status === EnrollmentStatus.CONFIRMED &&
        statuses.length === 1 &&
        statuses[0] === PaymentStatus.VALIDATED
      const retryClean =
        final.status === EnrollmentStatus.PENDING_PAYMENT &&
        statuses.length === 2 &&
        statuses[0] === PaymentStatus.REJECTED &&
        statuses[1] === PaymentStatus.PENDING

      if (!confirmedClean && !retryClean) {
        throw new Error(
          `estado inconsistente en la ronda ${round}: matrícula ${final.status}, pagos [${statuses.join(', ')}]`,
        )
      }
    }
  })
})

describe('R1-003: cap de tamaño del body antes de verificar la firma', () => {
  it('rejects an oversized declared body with 413 (before the 400/401 paths)', async () => {
    const big = JSON.stringify({ paymentCode: 'X'.repeat(8 * 1024), amount: 350 })

    const response = await POST(signedPost(big))

    expect(response.status).toBe(413)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toContain('demasiado grande')
  })

  it('rejects an oversized body without content-length (stream) with 413', async () => {
    const chunk = 'x'.repeat(4096)
    const raw = chunk + chunk // 8 KiB en dos chunks; sin content-length.
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(chunk))
        controller.enqueue(new TextEncoder().encode(chunk))
        controller.close()
      },
    })

    const response = await POST(
      new Request(BASE, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-banco-signature': sign(raw),
        },
        body: stream,
        // Node/undici exige duplex para cuerpos de stream.
        duplex: 'half',
      } as RequestInit),
    )

    expect(response.status).toBe(413)
  })

  it('still processes a small signed body normally', async () => {
    const { payment, fee } = await pendingWorld()

    const response = await POST(
      signedPost(JSON.stringify({ paymentCode: payment.paymentCode, amount: fee })),
    )

    expect(response.status).toBe(200)
  })
})
