// Tests de integración del dashboard del estudiante (F7, T1): la query de
// estado con pagos ordenados por `id` (S1/S4) y el timeline reconstruido
// desde datos reales, sin fechas (S8).

import { beforeEach, describe, expect, it } from 'vitest'

import {
  AcademicTermStatus,
  EnrollmentStatus,
  PaymentStatus,
} from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { buildEnrollmentTimeline } from '@/app/lib/estado'
import {
  getStudentEnrollmentsWithPayments,
  pickFeaturedEnrollment,
} from '@/app/lib/estado-queries'
import {
  createConfirmedEnrollment,
  createCourse,
  createCurriculum,
  createEnrollmentRecord,
  createSection,
  createStudent,
  createSchool,
  createTerm,
  dateFromToday,
  resetDb,
} from './helpers'

beforeEach(resetDb)

/** Ciclo anterior ya cerrado (más antiguo que el activo). */
async function closedTerm(code = '2025-II') {
  return createTerm({
    code,
    status: AcademicTermStatus.CLOSED,
    enrollmentStart: dateFromToday(-400),
    enrollmentEnd: dateFromToday(-380),
  })
}

async function createPayment(input: {
  enrollmentId: bigint
  paymentCode: string
  status: PaymentStatus
  bankReference?: string | null
}) {
  const enrollment = await prisma.enrollment.findUniqueOrThrow({
    where: { id: input.enrollmentId },
  })
  return prisma.payment.create({
    data: {
      enrollmentId: input.enrollmentId,
      paymentCode: input.paymentCode,
      amount: enrollment.amount,
      status: input.status,
      bankReference: input.bankReference ?? null,
    },
  })
}

describe('getStudentEnrollmentsWithPayments (S1/S4)', () => {
  it('returns the student enrollments newest term first, with payments ordered by id', async () => {
    const older = await closedTerm()
    const newer = await createTerm({ code: '2026-I' })
    const student = await createStudent({ studentCode: '20230045' })

    await createEnrollmentRecord({
      studentId: student.id,
      termId: older.id,
      sectionIds: [],
      status: EnrollmentStatus.REJECTED,
    })
    const newerEnrollment = await createEnrollmentRecord({
      studentId: student.id,
      termId: newer.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
      code: 'MAT-2026-I-20230045',
    })
    await createPayment({
      enrollmentId: newerEnrollment.id,
      paymentCode: 'UNFV-20261-20230045',
      status: PaymentStatus.REJECTED,
    })
    await createPayment({
      enrollmentId: newerEnrollment.id,
      paymentCode: 'UNFV-20261-20230045-2',
      status: PaymentStatus.PENDING,
    })

    const rows = await getStudentEnrollmentsWithPayments(student.id)

    expect(rows).toHaveLength(2)
    expect(rows[0].termId).toBe(newer.id)
    expect(rows[1].termId).toBe(older.id)
    expect(rows[0].term.code).toBe('2026-I')
    expect(rows[0].payments.map((payment) => payment.paymentCode)).toEqual([
      'UNFV-20261-20230045',
      'UNFV-20261-20230045-2',
    ])
    const ids = rows[0].payments.map((payment) => payment.id)
    expect([...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))).toEqual(ids)
    // El historial se ordena por `id`: el intento base queda antes del -2.
    expect(rows[0].payments[0].status).toBe(PaymentStatus.REJECTED)
    expect(rows[0].payments[1].status).toBe(PaymentStatus.PENDING)
  })

  it('only returns the enrollments of the given student', async () => {
    const term = await createTerm({ code: '2026-I' })
    const student = await createStudent({ studentCode: '20230045' })
    const other = await createStudent({ studentCode: '20230046' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: term.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
    })
    await createEnrollmentRecord({
      studentId: other.id,
      termId: term.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
    })

    const rows = await getStudentEnrollmentsWithPayments(student.id)

    expect(rows).toHaveLength(1)
    expect(rows[0].studentId).toBe(student.id)
  })

  it('includes term, items (section → course) and payments for the dashboard', async () => {
    const term = await createTerm({ code: '2026-I' })
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const course = await createCourse(curriculum.id, { code: 'INF-101' })
    const section = await createSection(course.id, term.id, { code: 'SEC-A' })
    const student = await createStudent({ studentCode: '20230045' })
    const enrollment = await createEnrollmentRecord({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
      status: EnrollmentStatus.CONFIRMED,
    })
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045',
      status: PaymentStatus.VALIDATED,
      bankReference: 'REF-9931',
    })

    const rows = await getStudentEnrollmentsWithPayments(student.id)

    expect(rows[0].term.code).toBe('2026-I')
    expect(rows[0].items).toHaveLength(1)
    expect(rows[0].items[0].section.course.code).toBe('INF-101')
    expect(rows[0].items[0].section.code).toBe('SEC-A')
    expect(rows[0].payments[0].bankReference).toBe('REF-9931')
  })

  it('returns an empty list for a student without enrollments', async () => {
    const student = await createStudent({ studentCode: '20230045' })

    expect(await getStudentEnrollmentsWithPayments(student.id)).toEqual([])
  })
})

describe('pickFeaturedEnrollment sobre filas reales (S1)', () => {
  it('features the enrollment of the active (OPEN) term', async () => {
    const older = await closedTerm()
    const newer = await createTerm({ code: '2026-I' })
    const student = await createStudent({ studentCode: '20230045' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: older.id,
      sectionIds: [],
      status: EnrollmentStatus.CONFIRMED,
    })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: newer.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
    })

    const rows = await getStudentEnrollmentsWithPayments(student.id)
    const featured = pickFeaturedEnrollment(rows)

    expect(featured?.term.code).toBe('2026-I')
    expect(featured?.status).toBe(EnrollmentStatus.PENDING_PAYMENT)
  })

  it('falls back to the newest enrollment when no term is active', async () => {
    const older = await closedTerm()
    const newer = await createTerm({
      code: '2025-I',
      status: AcademicTermStatus.CLOSED,
      enrollmentStart: dateFromToday(-700),
      enrollmentEnd: dateFromToday(-680),
    })
    const student = await createStudent({ studentCode: '20230045' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: older.id,
      sectionIds: [],
      status: EnrollmentStatus.CONFIRMED,
    })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: newer.id,
      sectionIds: [],
      status: EnrollmentStatus.REJECTED,
    })

    const rows = await getStudentEnrollmentsWithPayments(student.id)

    expect(pickFeaturedEnrollment(rows)?.term.code).toBe('2025-II')
  })

  it('returns null for a student without enrollments', () => {
    expect(pickFeaturedEnrollment([])).toBeNull()
  })
})

describe('buildEnrollmentTimeline sobre un historial real (S4/S8)', () => {
  it('orders registration, the rejected attempt, the retry and the current status', async () => {
    const term = await createTerm({ code: '2026-I' })
    const student = await createStudent({ studentCode: '20230045' })
    const enrollment = await createEnrollmentRecord({
      studentId: student.id,
      termId: term.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
      code: 'MAT-2026-I-20230045',
    })
    // S13 de F6: el intento rechazado es histórico; el reintento usa código -2.
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045',
      status: PaymentStatus.REJECTED,
    })
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045-2',
      status: PaymentStatus.PENDING,
    })

    const [row] = await getStudentEnrollmentsWithPayments(student.id)
    const events = buildEnrollmentTimeline({ ...row, termCode: row.term.code })

    expect(events.map((event) => event.title)).toEqual([
      'Matrícula registrada',
      'Intento de pago 1',
      'Intento de pago 2',
      'Pendiente de pago',
    ])
    expect(events[0].detail).toContain('MAT-2026-I-20230045')
    expect(events[0].detail).toContain('2026-I')
    expect(events[1].detail).toContain('UNFV-20261-20230045')
    expect(events[1].detail).toMatch(/Rechazado/)
    expect(events[1].detail).toMatch(/se generó un nuevo código para reintentar/i)
    expect(events[2].detail).toContain('UNFV-20261-20230045-2')
    expect(events[2].detail).toMatch(/Pendiente/)
    expect(events[2].detail).not.toMatch(/nuevo código/i)
    // S8: el timeline no tiene fechas (el schema no las guarda).
    const text = JSON.stringify(events)
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(text).not.toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  it('closes a confirmed enrollment with the validated payment and its bank reference', async () => {
    const term = await createTerm({ code: '2026-I' })
    const student = await createStudent({ studentCode: '20230045' })
    const enrollment = await createConfirmedEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [],
      code: 'MAT-2026-I-20230045',
    })
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045',
      status: PaymentStatus.VALIDATED,
      bankReference: 'REF-9931',
    })

    const [row] = await getStudentEnrollmentsWithPayments(student.id)
    const events = buildEnrollmentTimeline({ ...row, termCode: row.term.code })

    const validated = events[1]
    expect(validated.paymentStatus).toBe(PaymentStatus.VALIDATED)
    expect(validated.detail).toMatch(/Validado/)
    expect(validated.detail).toMatch(/referencia bancaria REF-9931/)
    expect(events[events.length - 1].title).toBe('Matrícula confirmada')
  })
})
