// Tests de integración de pagos (F6, T2): `ensureActivePayment` contra la
// base dedicada. Cubren S9 (importe copiado), S7 (código de pago) y S13
// (intentos históricos con código nuevo).

import { beforeEach, describe, expect, it } from 'vitest'

import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { ensureActivePayment } from '@/app/lib/pagos'
import {
  createEnrollmentRecord,
  createStudent,
  createTerm,
  resetDb,
} from './helpers'

beforeEach(resetDb)

/** Matrícula PENDING_PAYMENT con ciclo 2026-I (fee 350) y estudiante fijo. */
async function pendingEnrollmentWorld(fee = 350) {
  const term = await createTerm({ code: '2026-I', enrollmentFee: fee })
  const student = await createStudent({ studentCode: '20230045' })
  const enrollment = await createEnrollmentRecord({
    studentId: student.id,
    termId: term.id,
    sectionIds: [],
    status: EnrollmentStatus.PENDING_PAYMENT,
  })
  return { term, student, enrollment }
}

describe('ensureActivePayment — primer intento (S7/S9)', () => {
  it('creates the PENDING payment with the derived code and the copied amount', async () => {
    const { enrollment } = await pendingEnrollmentWorld()

    const result = await ensureActivePayment(enrollment.id)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payment.paymentCode).toBe('UNFV-20261-20230045')
    expect(Number(result.payment.amount)).toBe(350)
    expect(result.payment.status).toBe(PaymentStatus.PENDING)
    expect(result.payment.attempt).toBe(1)

    const stored = await prisma.payment.findMany({
      where: { enrollmentId: enrollment.id },
    })
    expect(stored).toHaveLength(1)
    expect(stored[0].status).toBe(PaymentStatus.PENDING)
    expect(stored[0].bankReference).toBeNull()
    // S9: el importe del pago copia el de la matrícula (no el del ciclo vivo).
    expect(stored[0].amount.equals(enrollment.amount)).toBe(true)
  })

  it('copies enrollment.amount even if the term fee changed afterwards', async () => {
    const { term, enrollment } = await pendingEnrollmentWorld(350)
    await prisma.academicTerm.update({
      where: { id: term.id },
      data: { enrollmentFee: 900 },
    })

    const result = await ensureActivePayment(enrollment.id)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(Number(result.payment.amount)).toBe(350)
  })
})

describe('ensureActivePayment — pago activo (S13)', () => {
  it('returns the same PENDING payment on a second call instead of creating another', async () => {
    const { enrollment } = await pendingEnrollmentWorld()

    const first = await ensureActivePayment(enrollment.id)
    const second = await ensureActivePayment(enrollment.id)

    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(second.payment.paymentId).toBe(first.payment.paymentId)
    expect(await prisma.payment.count({ where: { enrollmentId: enrollment.id } })).toBe(1)
  })

  it('creates the next attempt with suffix -2 after a REJECTED payment', async () => {
    const { enrollment } = await pendingEnrollmentWorld()

    const first = await ensureActivePayment(enrollment.id)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    await prisma.payment.update({
      where: { id: BigInt(first.payment.paymentId) },
      data: { status: PaymentStatus.REJECTED },
    })

    const second = await ensureActivePayment(enrollment.id)

    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.payment.paymentCode).toBe('UNFV-20261-20230045-2')
    expect(second.payment.attempt).toBe(2)
    expect(second.payment.status).toBe(PaymentStatus.PENDING)
    expect(Number(second.payment.amount)).toBe(350)
    // El intento rechazado queda como histórico de la matrícula.
    expect(await prisma.payment.count({ where: { enrollmentId: enrollment.id } })).toBe(2)
  })
})

describe('ensureActivePayment — matrícula no pagable (S13)', () => {
  it('rejects a CONFIRMED enrollment without creating a payment', async () => {
    const { enrollment } = await pendingEnrollmentWorld()
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: EnrollmentStatus.CONFIRMED },
    })

    const result = await ensureActivePayment(enrollment.id)

    expect(result).toMatchObject({ ok: false, code: 'NOT_PAYABLE' })
    expect(await prisma.payment.count()).toBe(0)
  })

  it('rejects a REJECTED enrollment', async () => {
    const { enrollment } = await pendingEnrollmentWorld()
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: EnrollmentStatus.REJECTED },
    })

    const result = await ensureActivePayment(enrollment.id)

    expect(result).toMatchObject({ ok: false, code: 'NOT_PAYABLE' })
  })

  it('reports a missing enrollment with a Spanish message', async () => {
    const result = await ensureActivePayment(BigInt(999_999))

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('ENROLLMENT_NOT_FOUND')
    expect(result.message).toMatch(/matrícula/i)
  })
})
